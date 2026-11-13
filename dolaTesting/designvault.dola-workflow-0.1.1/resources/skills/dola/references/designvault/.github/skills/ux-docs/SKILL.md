---
name: ux-docs
description: 讀取設計域 artifacts，產出 UX 文件供開發者參考。有需要才觸發。
caller: dola
---

# ux-docs

將設計域 artifacts 整理成開發者可讀的 UX 文件，聚焦流程、組件與互動規範。

## 何時用

- 已有設計規範或審查產物，想整理成開發文件
- 工程端需要可操作的 UX 摘要，而不是完整設計稿

## 快速判斷

- 讀取來源：設計規範、OpenSpec design、`project-scan` 產物、Figma 審查報告
- 產出章節：使用者流程、組件規範、互動規範、RWD 規範
- 若要含實作後數據或 a11y 稽核，改用 `closing-report`

## 輸入契約

- `artifactPaths`: `string[]`，optional；自訂 artifacts 路徑，未提供時自動讀取既有設計域來源
- `docFormat`: `markdown | html`，optional；預設 `markdown`
- `includeComponents`: `boolean`，optional；預設 `true`

## 輸出契約

- 格式：UX 文件（`docFormat` 指定格式），含使用者流程、組件使用規範、互動規範、RWD 規範四個必要章節
- 必要欄位：`sections` 清單、`outputPath`
- 降級行為：找不到任何設計域 artifacts 時，回報「無可用來源，請先跑 project-scan 或提供設計規範」，不憑空生成文件

## 驗收條件

- 0/1：輸出是否包含四個必要章節，缺一即不合格
- 0/1：無可用來源時是否明確回報並導向 `project-scan`
- 0/1：需要實作後數據或 a11y 稽核時，是否導向 `closing-report` 而非硬做

## 詳細說明

- 完整 I/O、來源與輸出章節：`SKILL-DETAIL.md`
