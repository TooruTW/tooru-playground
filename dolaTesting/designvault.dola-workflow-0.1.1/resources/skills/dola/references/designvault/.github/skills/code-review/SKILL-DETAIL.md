---
name: code-review-detail
description: 程式碼審查 skill 的完整流程、報告格式與輸出規則。
license: MIT
compatibility: Requires git.
caller: la-quality
metadata:
  author: Anonymous
  version: "1.0"
---

# Code Review Skill

## Interface

**Inputs:**

- `diffSource` (`string`, required): "git-diff" | "branch-name" | "code-snippet"
- `diffContent` (`string`, required): diff 內容或分支名稱
- `focusAreas` (`array[string]`, optional): ["security", "performance", "style", "tests"]
- `outputPath` (`string`, optional): 報告輸出路徑，不指定則寫入 `output/code-reviews/YYYY-MM-DD-{branch}.md`

**Outputs:**

- `report` (`string`): Markdown 格式的審查報告
- `outputPath` (`string`): 寫出路徑，預設 `output/code-reviews/YYYY-MM-DD-{branch}.md`
- `issues` (`array`): {severity: "critical"|"warning"|"info", file: string, line: number, message: string}
- `suggestions` (`array`): 改進建議

**Preconditions:**

- git 環境可用
- diff 內容有效
- `output/code-reviews/` 目錄可寫入

---

## 工作流程

### Step 1：取得 Diff

#### Copilot 模式

> 「請貼上 git diff，或告訴我分支名（我會幫你抓 diff）」

#### CI/CD 模式

> 自動執行 `git diff origin/main...HEAD --stat -- ':!*.md'`

---

### Step 2：分析代碼

讀取 diff，按以下維度分析：

- **🔴 嚴重問題**：安全漏洞、crash bug、邏輯錯誤
- **🟡 需要注意**：邊界情況未處理、性能問題、設計不一致
- **🟢 改善建議**：可讀性、命名、重構建議

---

### Step 3：生成報告

產出結構化 markdown 報告（見 `templates/report.md`）

---

## 報告格式

```markdown
# Code Review：<branch-name>

**日期**：<YYYY-MM-DD>
**比較基準**：origin/main

---

## 摘要

<2-3 句描述此變更的目的與範圍>

---

## 變更檔案清單

| 檔案 | 新增行數 | 刪除行數 | 說明 |
| ---- | -------- | -------- | ---- |
| ...  | ...      | ...      | ...  |

---

## 問題與建議

### 🔴 嚴重問題

<安全漏洞、crash bugs 等。若無則寫「無」>

### 🟡 需要注意

<邏輯錯誤、未處理邊界情況、性能問題等>

### 🟢 改善建議

<可讀性、命名、重構等非強制建議>

---

## 優點

<此 PR 做得好的地方>

---

## 結論

<整體評分與是否建議合併>
```

---

## 使用方式

### Copilot 實施

1. 在 GitHub Copilot Chat 中提問：「幫我 review 這個 PR」
2. 貼上 git diff 或提供分支名
3. Copilot 自動載入此 Skill，執行 review
4. 報告會逐段產出，可複製存檔

### CI/CD 實施

1. PR 建立或更新時，GitHub Actions 自動觸發
2. 執行 `ci/runner.sh` 抓取 diff
3. 生成 `code-review-{YYYY-MM-DD}.md` 報告
4. 報告存檔或作為 PR comment

---

## 核心規則

- **排除 .md 檔**：文檔變更不 review
- **大 diff 處理**：若 diff 超過 500 行，分批審完所有變更檔，並以檢查清單（已審／未審）追蹤進度；若真的因上限無法審完，結論必須明列未審檔案並標示「審查不完整」，不得給出整體通過（含「建議合併」）
- **語言**：報告一律繁體中文
- **時間戳**：報告檔名必須包含日期
- **免責聲明**：報告由 AI 自動生成，供參考用，人工審查為最終依據

---

## 自訂指南

如要調整 review 嚴格程度：

- 修改上方的「嚴重問題 / 需要注意 / 改善建議」分類
- 例：某些專案只要 🔴 + 🟡，不需要 🟢
- 更新此檔案即可

---

## 報告輸出路徑

程式碼審查完成後，產出的報告應存放在 OpenSpec checkpoint 系統中：

**目錄**：`output/checkpoints/`

**命名規約**：`YYYY-MM-DD_<change-name>_code-review.md`

**範例**：

```text
output/checkpoints/2026-03-31_add-realtime-collab_code-review.md
output/checkpoints/2026-03-30_fix-auth-bug_code-review.md
```

**歸檔時機**：當變更通過所有檢查簽核 (Allow) 且執行 `/opsx:archive` 時，報告應移至 `output/checkpoints/archive/` 目錄。

參考 [output/checkpoints/README.md](../../../README.md) 了解完整的報告管理規則。
