---
name: figma-audit-design-system
description: 稽核並整理既有 Figma 設計系統。需要檢查分類、規格版面、標題、畫布結構、元件命名、語意圖層命名、重複標籤，或找出畫面中該用既有元件卻沒有用的地方時使用。
---

# Figma Audit Design System

Use this skill when the design system already exists and the job is to inspect, verify, and fix structure or naming problems. Extracting new components from screens belongs to `figma-extract-design-system`.

## Tools

This skill reads and fixes Figma only through the `figma-console` MCP (Desktop Bridge), never the official Figma MCP (`use_figma`). Tool names below are bare (`figma_execute`); Claude Code exposes them as `mcp__figma-console__figma_execute`, other platforms may use a different prefix.

- First confirm the bridge with `figma_get_status`. If figma-console tools are not exposed or the bridge does not respond, stop and ask the user to open the Desktop Bridge plugin in Figma Desktop; do not guess the file structure.
- When several files are connected (`figma_list_open_files`), pass the target `fileKey` to every `figma_execute` call; `figma_capture_screenshot` takes no `fileKey` and captures the active file, so confirm it with `figma_get_status` first.
- Read with `figma_execute` only, returning a compact JSON summary (id, name, type, visible text, parent, position, layout mode), not raw node dumps.
- Scope every traversal to the target page, section, or frame, plus the sections or pages that hold the file's components when target 7 needs them for comparison (`figma.getNodeByIdAsync`, `node.findAll`); never `figma.root.findAll`, which times out the bridge on large files.
- Do not call `figma_get_file_data` or `figma_get_component_image` (REST API, large payloads, rate limits). Use `figma_capture_screenshot` only for visual checks of specific nodes.
- Cap returned example lists (for example 200 items) but count every match in full, and give the total when a list is cut; truncate text to 80 characters, and convert `figma.mixed` to a string before returning.
- Apply each fix batch in one `figma_execute` call; `await figma.loadFontAsync(node.fontName)` before changing text; return the changed node ids for the re-audit.
- For large pages raise `timeout` (max 30000) instead of retrying. If calls keep timing out, stop and report; do not retry in a loop.

## Audit targets

Review in order. The report category for each target is in brackets.

Targets 1-4 apply only when the scope has a spec layout (category titles, spec titles, and canvases laid out on a page or section). If components sit loose on a design page, mark targets 1-4 as not applicable with the reason and audit 5-8 only.

1. Category structure `[category mismatch]`
   - each category title matches the specs below it and sits at the top of its group
   - components are grouped by function, not by page
2. Spec structure `[spec mismatch]`
   - `Title` is above `Canvas`
   - `Canvas` uses the same auto layout and padding pattern as the rest of the library
3. Title consistency `[instance/title mismatch]`
   - the spec title matches the component name, and the canvas shows that component (the whole set when it has variants)
4. Duplicate naming `[duplicate naming]`
   - no repeated visible titles that refer to different components, and no stale labels such as a button title above unrelated specs; inspect real text nodes, not only frame names
5. Component naming `[component naming]`
   - component names are functional and unique; no page-based naming unless the project explicitly uses it
6. Semantic layer naming, key layers only `[layer naming]`
   - flag Figma default names (a default type name optionally followed by a number, such as `Frame 12`, `Group 3`, `Text`) only on key layers inside components:
     - text layers
     - layers referenced by component properties (boolean visibility, text, instance swap)
     - nested instances (icon or content slots)
     - frames, groups, or instances that are direct children of a component or variant
   - also flag the same role named differently across variants: variant switching keeps overrides by matching layer names
   - do not flag decorative shapes and vectors, deeper wrapper frames, or anything inside icon components; lowercase icon names such as `image` or `star` are valid
   - report per component: key generic count, plus up to 5 example layer paths
   - for frames whose primary behavior is scrolling, apply the direction-specific `ScrollView` naming rules in [references/frame-naming.md](references/frame-naming.md)
7. Missing component usage `[should use component]`
   - find places that should use an existing component (local, or a library component already used in the file) but do not
   - candidates are frames or groups outside any instance that match a component by:
     - name: the node or its key layers carry the component's names (for example a `btn` frame with a `label` text): likely a detached instance
     - structure: size within 2px, the same child type sequence, and the same fill and corner radius as one of its variants
     - composite: a frame that wraps an instance plus raw siblings and together matches another variant of that component (for example a `form_input` instance with a hand-drawn arrow box that equals its dropdown variant)
     - near: matches by structure but differs in a fill, icon, or text style that no variant has (for example a status chip in a color the component lacks); report it as a copy that should be an instance, and list the missing variant under `toExtract`
   - also flag instances whose main component was deleted; they no longer receive updates
   - report each match with screen, node, component and variant, and how it matched; structure-only matches need the user to confirm
   - scan one screen per `figma_execute` call; each call reads the component variants (name, size, child type sequence, fill, radius) inside the plugin and returns only the matches, so the comparison data never passes through the bridge
   - do not count instances per screen or flag a screen for having few of them
8. Top-level frame naming `[frame naming]`
   - infer the existing convention from the majority of top-level frame names and report against it (against the recommended `UI{nn}-{前台|後台}-{頁面名稱}`, for example `UI05-前台-選擇報名類別`, when none is found); in the same stop that asks which items to fix, ask which format renaming should follow: the existing one, the recommended one, or one the user provides; each option shows the actual format and an example, not a label such as "建議規範"
   - report duplicate names and inconsistent sub-numbering; see [references/frame-naming.md](references/frame-naming.md)

## Audit method

1. Confirm the bridge, resolve the scope to node ids, inspect the page structure, and decide whether a spec layout exists.
2. Compare established sections with new or suspect ones and record every mismatch before changing anything.
3. Report the mismatches grouped by category, list not-applicable targets with the reason, write the HTML report (see Report), then stop and ask which items to fix.
4. Fix only the confirmed items, in small batches, and re-audit after each batch.

## Fix rules

- Never write to Figma before the user confirms in chat which items to fix; a request to fix only sets `applyFixes` and does not confirm a list the user has not seen.
- Do not rename blindly; fix visible text and layer names together. When the title is right, fix the instance name; when the instance is right, fix the title.
- When grouping and category title disagree, fix the grouping first, then the title.
- Keep spec layout consistent with the established library pattern.
- Detached instance: replace it with an instance of the matching component and variant, restoring its visible text, by "Rebind screens" in [build-and-rebind.md](../figma-extract-design-system/references/build-and-rebind.md).
- Rename top-level frames only from a renaming list the user confirmed.
- Converting one existing node into a component (an icon, a single frame) is in scope: build it by the single-node rule in [build-and-rebind.md](../figma-extract-design-system/references/build-and-rebind.md) and screenshot it for the user before replacing other copies. Building components from repeated patterns or adding variants belongs to `figma-extract-design-system`: list those items under `toExtract` so the caller can hand them off after the user confirms.

## Validation checklist

- After each fix batch, re-audit the fixed targets; the pass is done when none of them shows remaining findings.
- When only auditing, record the current state of each applicable target without fixing anything.

## Report

After listing the mismatches in chat, also write a single-file HTML report. Paths in this section and in Cleanup are relative to the DesignVault root (the repo that holds `.github/skills/`); when the working directory is another project, `cd` to that root first or prefix every path with it.

1. Write the audit data as JSON to `output/.tmp-figma-audit-design-system/audit.json`.
2. Run `node .github/skills/figma-audit-design-system/scripts/render-report.js output/.tmp-figma-audit-design-system/audit.json --root <DesignVault root>`. It validates the JSON, fills `templates/audit-report.html`, and writes `output/figma-audits/{auditedAt}-{target}.html` without overwriting an existing report. If validation fails, fix the JSON from the error list and rerun.
3. In chat, give the short mismatch list and the report path; do not repeat the full report.

JSON fields: `file {name, fileKey}`, `auditedAt` (YYYY-MM-DD), `mode` (`audit` | `fix`), `target`, `title?`, `auditor?`, `scope {label, summary}`, `summary`, `dimensions [{key, label, weight?, score?, basis?}]`, `overall? {score, basis}`, `findings [{id, dimension, severity, title, detail, recommendation, evidence [{nodeId, nodeName, frameName, value}], evidenceTotal}]`, `notApplicable [{target, reason}]`, `priorities? [{title, why, gain}]`, `panels? [{type, title, sub?, wide?, ...data}]`, `strengths`, `method`, `limitations`.

Panel data by type: `bars` → `rows [{label, value, display?, warn?}]`; `stack` → `segments [{label, value, tone?}]`; `kpis` → `items [{label, value}]`; `table` → `columns [...]` and `rows [[...]]`; `contrast` → `rows [{fg, bg, ratio, required, count?}]`. `value`, `ratio`, and `required` are numbers.

- This skill's own findings use the dimension `{ key: "components", label: "元件與命名" }`. Add other dimensions (for example tokens or a11y) only when the caller supplies findings from other skills for them.
- Severity by impact: `high` when a fix to the main component will not reach screens (detached instances, copies that should be instances, instances of deleted components); `medium` for duplicates and key-layer naming that breaks variant overrides; `low` for cosmetic naming.
- Do not publish the report as a hosted page unless the user asks.

## 輸入契約

- `projectScope`: string，optional，要稽核的 Figma 頁面、section 或 frame（名稱、節點 ID 或連結）；未指定節點時使用目前選取，沒有選取時使用目前頁面
- `applyFixes`: boolean，optional，預設 false；使用者明確要求修正時才為 true。false 只產出 mismatch 清單；true 時依 Fix rules 確認後分批修正

## 輸出契約

- 格式：對話中的 mismatch 清單（依 Audit targets 標示的分類）+ 修正後的重新稽核結果 + `output/figma-audits/` 的單檔 HTML 報告
- 必要欄位：mismatchList（含分類）、toExtract、fixesApplied、validationResult、reportPath
- toExtract：需要新元件或新變體、交給 `figma-extract-design-system` 的項目，每項附所在畫面、節點與需要的元件或變體；沒有時為空；報告中以 `table` panel 列出
- 降級行為：Desktop Bridge 未連線時停止並請使用者開啟外掛，不憑猜測產出稽核結果；`applyFixes` 為 false 時 fixesApplied 為空，validationResult 只反映目前狀態

## 驗收條件

- 0/1：Figma 讀寫是否全部經 `figma-console`（`figma_execute`／`figma_capture_screenshot`），未呼叫官方 Figma MCP、`figma_get_file_data` 或 `figma_get_component_image`
- 0/1：節點走訪是否限定在 `projectScope` 指定的頁面、section 或 frame，以及第 7 項比對所需的元件所在 section 或頁面
- 0/1：是否先報告 mismatch 清單再動手修改，而非邊看邊改
- 0/1：是否以 `render-report.js` 產出 `output/figma-audits/` 的 HTML 報告，並在對話中附上路徑
- 0/1：沒有規格版面時，是否把目標 1-4 標為不適用，而非硬套檢查
- 0/1：只稽核時（`applyFixes` 為 false 或使用者未確認修正），是否列出各適用目標的目前狀態就完成，未為了通過而自行修正；有修正時，是否在修過的目標重新稽核沒有殘留問題後才視為完成

## Cleanup

Keep temporary files (the audit JSON, Figma response caches) only in `output/.tmp-figma-audit-design-system/`, and delete that directory each time an HTML report is written: `Remove-Item output/.tmp-figma-audit-design-system -Recurse -ErrorAction SilentlyContinue`. Reports in `output/figma-audits/` stay. Never delete anything else under `output/` or use wildcards such as `output/*.json`.
