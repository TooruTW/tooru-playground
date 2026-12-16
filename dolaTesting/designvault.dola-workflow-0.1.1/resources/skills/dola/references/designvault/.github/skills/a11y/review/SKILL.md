---
name: a11y-review
description: a11y 的底層審查模組；讀上一份掃描結果，執行四層無障礙審查（修復驗證／副作用／補充／人工）並依 decision-matrix 產出 Allow／Block／Defer 簽核。由 /a11y 的 gate 模式載入，沒有獨立指令。
---

# a11y-review — 無障礙審查與簽核

**Last Updated:** 2026-11-06

由 `/a11y <路徑> --mode G`（gate 模式）載入，沒有 `/a11y-review` 指令。gate 流程見 [../SKILL-DETAIL.md](../SKILL-DETAIL.md)。

## 執行

1. 讀上一份掃描結果（gate 的 scan 步驟或修復後重掃結果），不自行重掃
2. 依序跑四層：修復驗證／副作用／補充／人工；四層唯一定義見 [SKILL-DETAIL.md](./SKILL-DETAIL.md)
3. 依 [reports/decision-matrix.md](./reports/decision-matrix.md) 輸出 Allow／Block／Defer 三者之一
4. 以 [reports/audit-report.template.md](./reports/audit-report.template.md) 產出報告

## 報告輸出路徑

`output/checkpoints/YYYY-MM-DD_<change-name>_a11y-review.md`（目錄不存在時建立；命名慣例見 `.github/skills/_project/conventions/SKILL.md`）
