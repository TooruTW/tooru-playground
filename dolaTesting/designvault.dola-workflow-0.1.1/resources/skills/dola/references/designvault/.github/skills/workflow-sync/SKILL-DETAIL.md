---
name: workflow-sync-detail
description: Git push 前 openspec 健康檢查的完整流程、修正規則與邊界條件。
caller: dola
license: MIT
metadata:
  author: Anonymous
  version: "1.0"
---

# workflow-sync Skill

## Interface

**Inputs:**

- `mode` (`string`, optional): `"preview" | "auto-fix"`；`preview` 先顯示預覽再確認，`auto-fix` 直接套用可機械化修正並只對孤兒 changes 詢問
- `autoFix` (`boolean`, optional, deprecated): 舊參數；`true` 等同 `mode: "auto-fix"`，`false` 等同 `mode: "preview"`

**Outputs:**

- `orphanChanges` (`array`): 偵測到的孤兒 change 清單
- `specDrifts` (`array`): 已修正的 spec drift 清單
- `workflowDrifts` (`array`): 已修正的 WORKFLOW.html drift 清單
- `status` (`string`): `"healthy" | "fixed" | "needs-input"`

**Preconditions:**

- `openspec/changes/` 目錄存在
- `WORKFLOW.html` 存在於專案根目錄
- `.github/skills/` 目錄存在

---

## 使用情境

```text
git push 前的標準健康確認流程：

1. 使用者完成實作，說「完成了」「要 push 了」「可以推了」
2. dola 自動在允許 push 前呼叫此 skill
3. 確認 openspec 三個區塊都乾淨後，才告知「可以 push」

也可以手動執行：/workflow-sync
```

模式規則：

- `mode: "preview"`：先顯示修正預覽，待使用者確認後才套用
- `mode: "auto-fix"`：直接套用 spec drift 與 WORKFLOW.html drift，只保留孤兒 changes 決策問題

---

## 工作流程

### Step 1：快速掃描三個區塊

#### 區塊 A — 孤兒 Changes

掃描 `openspec/changes/` 的直接子目錄，排除 `archive/`：

```bash
ls openspec/changes/ | grep -v "^archive$"
```

任何存在的目錄即為孤兒 change 候選。讀取每個孤兒 change 的 `proposal.md` 中的 `## What Changes` 段落作為摘要。

#### 區塊 B — Spec Drift

掃描 `openspec/changes/archive/*/specs/` 下的所有檔案：

```text
openspec/changes/archive/<change-name>/specs/<capability>/spec.md
```

比對 `openspec/specs/<capability>/spec.md`，判斷 delta spec 的內容是否已完整反映在主 spec 中。

> 判斷邏輯：若 delta spec 的標題（H2/H3）或關鍵段落在主 spec 中找不到對應，標記為 drift。

#### 區塊 C — WORKFLOW.html Drift

C1 — Skills 清單：

- 讀取 `.github/skills/` 下每個子目錄的 `SKILL.md` frontmatter（name, description）
- 排除 `_core/`、`_project/`、`_shared/` 開頭的目錄
- 比對 `WORKFLOW.html` 中 `<ul class="arch-items">` 內的 skill 名稱

C2 — Changelog 條目：

- 讀取 `openspec/changes/archive/` 的所有目錄名稱（格式 `YYYY-MM-DD-<name>`）
- 比對 `WORKFLOW.html` changelog 區塊中的條目（搜尋 `<!-- changelog -->` 標記或 class 名稱）

---

### Step 2：顯示健康報告預覽

```text
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
🔍 workflow-sync — openspec 健康報告
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

A. 孤兒 Changes        [N 個]
B. Spec Drift          [N 個]
C. WORKFLOW.html Drift [N 個]
```

若全部為 0：

```text
✓ openspec 狀態健康，可以 push
```

結束，不再詢問。

若 `mode = "auto-fix"`，本步驟仍需輸出健康摘要，但不等待 drift 修正確認。

---

### Step 3：顯示即將執行的修正清單

若有 drift，顯示：

```text
即將執行以下修正：

[自動] B. 合併 spec drift
  → openspec/specs/color-scale-output-format/spec.md ← archive/2026-05-12-color-scale.../

[自動] C. 更新 WORKFLOW.html skills 清單
  → 新增：color-scale / usability-testing

[需決策] A. 孤兒 Changes（需你確認每一個）
  → workflow-sync（建立中，正在開發）

確認執行以上修正？[Y/n]
```

若 `mode = "preview"`，使用者選 `n`：列出未修正項目後繼續，不強制。

若 `mode = "auto-fix"`：跳過這個確認提示，直接進入 Step 4 執行可機械化修正。

---

### Step 4：執行修正

#### A. 孤兒 Changes（需人工決策）

對每個孤兒 change 逐一詢問：

```text
孤兒 change：<change-name>
摘要：<proposal.md 的 What Changes 段落>

[A] Archive 它（呼叫 openspec-archive-change）
[W] 標記為 WIP，繼續留著（不動）
[S] 跳過，本次不處理
```

若使用者選 `[A]`：呼叫 `openspec-archive-change` skill，傳入 `changeName`。

#### B. Spec Drift（自動修正）

將 delta spec 的內容合併寫入對應的 `openspec/specs/<capability>/spec.md`：

- 若主 spec 不存在：直接以 delta spec 內容建立
- 若主 spec 存在：在文件末尾或對應章節後附加 delta 內容，並在行首標記 `<!-- synced from: <archive-path> -->`

#### C. WORKFLOW.html Drift（自動修正）

C1 — 更新 skills 清單：

- 找到 `WORKFLOW.html` 中 `<div class="arch-layer skills">` 內的 `<ul class="arch-items">`
- 依 SKILL.md frontmatter 的 `name` 重建清單項目，保持原有 HTML 格式：

```html
<li><span class="dot"></span>skill-name</li>
```

- 加入 `<!-- workflow-sync: auto-generated YYYY-MM-DD -->` 注釋於 `</ul>` 前

C2 — 更新 changelog：

- 找到 WORKFLOW.html 的 changelog 區塊
- 對每個缺失的 archive 條目，從 `proposal.md` 提取 `## What Changes` 段落與 `## Impact` 段落
- 在 changelog 最前插入新條目，格式對齊現有條目的 HTML 結構

---

### Step 5：輸出修正摘要

```text
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
✓ workflow-sync 完成
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

已修正：
  ✓ [B] 合併 2 個 spec drift
  ✓ [C] 更新 WORKFLOW.html skills 清單（新增 3 個）
  ✓ [C] 補上 2 個 changelog 條目

待處理：
  ⚠ [A] workflow-sync change 標記為 WIP（使用者決定繼續留著）

可以 push 了。
```

---

## 邊界條件

| 情況 | 處理 |
| --- | --- |
| `openspec/changes/` 只有 `archive/` 子目錄 | 跳過區塊 A，顯示「無孤兒 changes」 |
| archive 的 change 沒有 `specs/` 子目錄 | 跳過該 change 的 spec drift 檢查 |
| WORKFLOW.html 找不到 changelog 區塊 | 只執行 skills 清單修正，跳過 C2，輸出警告 |
| 使用者選擇 `[n]` 不修正 | 列出未修正項目，提醒使用者，仍可繼續 push |
| delta spec 內容與主 spec 完全一致 | 標記為「已同步」，不執行寫入 |
| SKILL.md 沒有 name frontmatter | 以目錄名稱作為 fallback |
