---
name: figma-extract-design-system
description: 從既有 Figma 畫面萃取可重用的設計系統。需要找出畫面中重複、還沒做成元件的結構，審查來源畫面、辨識基礎、圖示、原子元件與組合元件、判斷不應萃取的內容、提出建置計畫，並在 Figma 建立及重新綁定設計系統時使用。
---

# Figma Extract Design System

Use this skill to turn repeated structures in existing Figma screens into components and rebind the screens to them. Scope can be a whole set of screens or a single pattern (for example one status badge across chosen screens); for a single pattern, only the relevant steps apply.

Do not start by creating components. Start by understanding structure.

Checking the finished library (naming, detached instances, places that should use a component) belongs to `figma-audit-design-system`; this skill does not normalize the library.

## Tools

This skill reads and writes Figma only through the `figma-console` MCP (Desktop Bridge), never the official Figma MCP (`use_figma`). Tool names below are bare (`figma_execute`); Claude Code exposes them as `mcp__figma-console__figma_execute`.

- First confirm the bridge with `figma_get_status`. If it does not respond, stop and ask the user to open the Desktop Bridge plugin; do not guess the file structure or pretend writes can proceed.
- When several files are connected (`figma_list_open_files`), pass the target `fileKey` to every `figma_execute` call; `figma_capture_screenshot` takes no `fileKey` and captures the active file, so confirm it with `figma_get_status` first.
- Read with `figma_execute` only, scoped to the source frames plus the sections or pages that hold the file's components, for comparison (`figma.getNodeByIdAsync`, `node.findAll`); never `figma.root.findAll`. Return compact JSON, not raw node dumps.
- Do not call `figma_get_file_data` or `figma_get_component_image` (REST API, large payloads, rate limits). Use `figma_capture_screenshot` for visual checks.
- Write in batches with `figma_execute`, inside a Section. `await figma.loadFontAsync(...)` before touching text, return changed node ids, and on failure remove partial nodes before retrying.
- Cap returned example lists but count every match in full, and give the total when a list is cut; truncate text to 80 characters, convert `figma.mixed` to a string before returning. For large frames raise `timeout` (max 30000) instead of retrying in a loop.

## Workflow

1. Resolve the source screens to node ids and read them. Record repeated patterns with counts and the screens they appear on, plus source issues to fix later: nested instances whose main component was deleted, near-identical values (a color or padding off by a few units), and names that no longer match the visible text.

2. Classify candidates into foundations, icons, primitive components (button, input, chip, checkbox / radio, list item), and composed components (tab bar, action bar, card, dialog). Compare each with existing components first (local, and library components already used in the file): an exact match is not a new component (list it under `不該抽 / Do Not Extract` with the component to rebind to), and one that needs a new variant goes to `要修改 / To Modify`. Do not extract page-only wrappers, decorative geometry, simple dividers, background rectangles, or container shapes with no independent meaning.

3. Present the review below, then stop and wait for the user to confirm. When the caller passes `confirmed` items, read only the screens they name and still run step 2 for them; mark them as confirmed in the review, and stop only for decisions they leave open or for items step 2 changed (for example one that needs only a new variant). Otherwise the earlier confirmation stands. When `confirmed` records components already built and approved from their screenshot, skip steps 2-6 for them and go to step 7; step 2 would otherwise match the new components against themselves.

4. Before the first write, remind the user to save a version in Figma (File → Save to version history). If the review included a foundations choice, apply what the user confirmed: create variables or styles (`figma_setup_design_tokens` / `figma_batch_create_variables`), reuse the file's existing styles, or keep raw values. Recommend raw values when the project's tokens live in code (for example a PrimeVue preset), so there is one source of truth.

5. Build in order: icons as standalone components (no raw vectors embedded in larger components), then primitives, then composed components. Follow [references/build-and-rebind.md](references/build-and-rebind.md).

6. Show a screenshot of the new components and wait for the user to confirm before rebinding any screen.

7. Rebind the screens by the steps in [references/build-and-rebind.md](references/build-and-rebind.md), applying the confirmed decisions and source fixes. Report drift and side effects (for example two nodes that become identical after unifying their colors).

8. Suggest running `figma-audit-design-system` on the new components.

## Review before creation

- scope (file, screens, or the single pattern)
- reusable patterns, with counts and screens
- source issues found
- foundations choice (create, reuse existing styles, or raw values), only when the patterns need colors or type the file has no style for
- `要新增 / To Add`
- `要修改 / To Modify`
- `不該抽 / Do Not Extract`
- `需要你決定 / Decisions`: choices that are not right or wrong (which color or icon a status uses, whether to merge with an existing component), each with a recommendation
- implementation order

## Library rules

Match the target file's existing conventions first: where components live, naming style (case, separators, language), and variant property names. Do not impose a spec layout (category title, spec title, Title above Canvas) the file does not use.

- group components by function, not by page; keep component names unique
- name variant properties by meaning (`Tone`, `Size`, `State`), not `Property 1`
- give key layers semantic names (text, icon slots, swapped regions), and use the same name for the same role in every variant: variant switching keeps overrides by matching layer names

## Validation checklist

After extraction, confirm:
- component names are unique
- rebound screens use instances of the new components, and no raw copies remain where a component should exist
- no unexplained drift (bounding boxes compared per node; screenshots of affected regions)

## 輸入契約

- `sourceScreens`: string，optional，要抽取的來源畫面、section 或頁面（名稱、節點 ID 或連結），可再指定只抽某一種元件；未指定時使用目前選取，沒有選取時先問使用者
- `confirmed`: list，optional，使用者已確認的項目與決定（元件、所在畫面、變體、foundations 選擇；元件已建好並看過截圖時附元件節點 ID），例如從稽核轉來或重新派發時；有值時依 Workflow 第 3 步處理

## 輸出契約

- 格式：審查清單（要新增／要修改／不該抽／需要你決定）+ 建立後的 Validation checklist 結果
- 必要欄位：reviewList、buildOrder、fixesApplied、validationResult
- 降級行為：Desktop Bridge 未連線時停止並請使用者開啟外掛，不憑猜測產出清單，也不得假裝已完成 write 步驟

## 驗收條件

- 0/1：Figma 讀寫是否全部經 `figma-console`，未呼叫官方 Figma MCP、`figma_get_file_data` 或 `figma_get_component_image`
- 0/1：節點走訪是否限定在 `sourceScreens` 指定的範圍，以及比對所需的元件所在 section 或頁面
- 0/1：是否先產出審查清單並經使用者確認（或由 `confirmed` 帶入且第 2 步比對沒有改變）才開始建立
- 0/1：元件建好後是否先給使用者確認，確認後才套用到畫面
- 0/1：Validation checklist 三項是否全數確認通過

## Cleanup

If temporary files are needed, keep them only in `output/.tmp-figma-extract-design-system/` and delete that directory when done: `Remove-Item output/.tmp-figma-extract-design-system -Recurse -ErrorAction SilentlyContinue`. Never delete anything else under `output/` or use wildcards such as `output/*.json`.
