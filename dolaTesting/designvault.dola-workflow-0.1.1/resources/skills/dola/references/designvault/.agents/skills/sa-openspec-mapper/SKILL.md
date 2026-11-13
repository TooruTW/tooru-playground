---
name: sa-openspec-mapper
description: 將 SA 互動式 HTML 原型轉成 OpenSpec capability map、change 草稿與跨來源規格漂移報告。
caller: dola
allowed-tools: Bash(node .github/skills/sa-openspec-mapper/scripts/scan-sa-html.js:*)
---

# sa-openspec-mapper（Codex adapter）

這是 Codex 的 discovery 入口；完整規則仍以 canonical skill 為準。

## 執行

1. 先讀 `.github/skills/sa-openspec-mapper/SKILL.md`。
2. 需要雙軸判定、drift 分類細節或輸出範本時，再讀同目錄的 `SKILL-DETAIL.md`。
3. 需要靜態掃描 SA HTML 時，執行 `node .github/skills/sa-openspec-mapper/scripts/scan-sa-html.js <folder> --format markdown|json`。

## 邊界

- 使用者要把 SA 原型轉成 OpenSpec、或要比對 SA/Mock/API/Backend 是否一致時使用；不用來回填已完成程式碼的規格（見 `openspec-backfill`）或反查既有實作缺口（見 `openspec-gap-audit`）。
- 除非使用者明確要求，不建立或修改 `openspec/changes/`，永不直接手改 `openspec/specs/` 當捷徑。
