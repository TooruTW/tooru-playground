---
description: Repo 衛生檢查與不定期維護，掃描垃圾檔、重複定義、ignore drift 與可安全清理項
---

執行 repo 衛生檢查。先做掃描並分類為可直接清理、需人工確認、ignore 規則補強三類；若使用者已明示要處理，再執行低風險機械化清理。

**輸入**：`/repo-hygiene` 後面可以加上範圍或模式，例如：

- `/repo-hygiene`
- `/repo-hygiene 掃描 web-vue-template`
- `/repo-hygiene fix DesignVault`

**步驟**：

1. 解析目標範圍與模式；未指定時預設 `scan`
2. 呼叫 `repo-hygiene` skill，輸出 `safe_to_delete`、`manual_review`、`ignore_updates`、`validation`
3. 若模式為 `scan`，先只回報，不自動刪除不明項目
4. 若模式為 `fix` 或使用者明示「直接處理」，只修機械化低風險項目，再執行驗證
