---
name: design-review-report
description: 設計審核 HTML 報告產出器 — 接收 la-design 的三級分類審核結果，產出自包含靜態 HTML 報告，存至 output/design-reviews/。觸發時機：la-design 完成任一 Pass 審核後。
caller: la-design
---

# design-review-report

把 `la-design` 的 Pass 結果轉成自包含 HTML 報告，輸出到 `output/design-reviews/`。

## 何時用

- `la-design` 完成 Pass 1 或 Pass 2 後
- 需要可分享、可列印的單檔 HTML 報告時

## 快速判斷

- 輸入核心：`report_pass`、`report_date`、`report_target`
- 模板：`templates/report.html`
- 結論規則：有 Block 就退回；無 Block 依 Pass 決定進下一關或交付工程
- HTML 單檔輸出，不用外部 CDN

## 重點資料

- issue rows 必須帶 `data-id`、`data-sev`、`data-title`
- 元件視角輸出填在 `{{components_html}}`
- 檔名採 `{date}-pass{N}-{target}.html`

## 輸入契約

- `reviewData`: `object`，required；`{pass: 1|2, date: YYYY-MM-DD, target: string, blocks: array, suggestions: array}`
- `templatePath`: `string`，optional；預設 `templates/report.html`
- `outputPath`: `string`，optional；未提供則寫入 `output/design-reviews/{date}-pass{N}-{target}.html`

## 輸出契約

- 格式：自包含單檔 HTML（CSS inline，無外部 CDN／字型）
- 必要欄位：`reportPath`（實際寫入路徑）；issue rows 須含 `data-id`、`data-sev`、`data-title`
- 降級行為：`reviewData` 缺必要欄位時停止產出並回報缺哪個欄位；`output/design-reviews/` 目錄不存在時先建立，不覆蓋既有同名報告（疊加管理）

## 驗收條件

- 0/1：輸出的 HTML 是否為單檔且不依賴外部 CDN
- 0/1：每筆 issue row 是否都帶 `data-id`、`data-sev`、`data-title`
- 0/1：檔名是否符合 `{YYYY-MM-DD}-pass{1|2}-{target}.html` 規則

## 詳細說明

- 完整輸入格式、佔位符、元件 HTML 結構與檔名規則：`SKILL-DETAIL.md`
