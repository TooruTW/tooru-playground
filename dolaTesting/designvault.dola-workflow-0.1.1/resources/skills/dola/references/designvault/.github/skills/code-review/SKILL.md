---
name: code-review
description: 審查程式碼變更，產出涵蓋安全漏洞、錯誤與改善建議的結構化 Markdown 報告。審查 PR、分析 git diff，或合併前執行程式碼品質檢查時使用。
license: MIT
compatibility: Requires git.
caller: la-quality
metadata:
  author: Anonymous
  version: "1.0"
---

# code-review

程式碼審查入口，根據 diff 產出繁中 markdown 報告，聚焦嚴重問題、注意事項與改善建議。

## 何時用

- review PR
- 分析 git diff 或指定分支
- 合併前做結構化品質檢查

## 快速判斷

- diff 來源：`git-diff`、`branch-name`、`code-snippet`
- 分析維度：🔴 嚴重問題、🟡 需要注意、🟢 改善建議
- 文檔變更不 review
- diff 超過 500 行時，分批審完所有變更檔，以檢查清單追蹤已審／未審檔案；不得只挑部分檔案審查

## 輸入契約

- diffSource: enum(git-diff / branch-name / code-snippet)，required
- diffContent: string，required，diff 內容或分支名稱
- focusAreas: string[]，optional，限縮審查維度（security / performance / style / tests）
- outputPath: string，optional，未指定則寫入 `output/code-reviews/YYYY-MM-DD-{branch}.md`

## 輸出契約

- 格式：Markdown 報告，含摘要、變更檔案清單、🔴🟡🟢 三段問題分類、優點、結論
- 必要欄位：report、issues（severity/file/line/message）、suggestions
- 降級行為：diff 超過 500 行時分批審完所有變更檔；若因上限無法審完，結論必須明列未審檔案並標示「審查不完整」，不得給出整體通過；純文檔（.md）變更不 review；`diffSource`/`diffContent` 缺失（如僅收到「code review」裸詞）時先追問要審查什麼，不得假設或假造 diff

## 驗收條件

- 0/1：報告是否包含 🔴 嚴重問題 / 🟡 需要注意 / 🟢 改善建議三段，無問題時寫「無」而非省略
- 0/1：diff 超過 500 行時是否分批審完所有變更檔；未審完時結論是否明列未審檔案並標示「審查不完整」，而非給出整體通過
- 0/1：純文檔（.md）變更是否被排除於審查範圍外

## 詳細說明

- 完整 I/O、報告格式、Copilot/CI 流程與輸出路徑：`SKILL-DETAIL.md`
