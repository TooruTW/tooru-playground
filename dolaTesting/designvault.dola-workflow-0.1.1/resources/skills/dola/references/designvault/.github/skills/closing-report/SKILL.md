---
name: closing-report
description: 跨域讀取所有 artifacts，產出結案文件草稿（設計理念、易用性報告）。需要結案文件時觸發，由 AI 先產出草稿。
caller: dola
---

# closing-report

跨域讀取設計、前端、品質與 a11y artifacts，產出結案文件草稿，最後仍需人工審閱定稿。

## 何時用

- 專案收尾，需要一份可交付的結案草稿
- 想把設計理念、易用性、技術實作與後續建議整合成一份文件

## 快速判斷

- 來源域：設計、前端、品質、a11y
- 產出章節：設計理念、易用性分析、技術摘要、後續建議
- 無法從 artifacts 得到的內容會標記 `[待補充]`
- 若只要設計域文件，改用 `ux-docs`

## 輸入契約

- projectPath: string，required，專案根目錄
- reportType: enum(full / design-only / ux-only)，optional，預設 full
- outputPath: string，optional，未指定則寫入 `output/closing-reports/YYYY-MM-DD-closing.md`

## 輸出契約

- 格式：Markdown 結案草稿，涵蓋設計理念、易用性分析、技術摘要、後續建議四章節
- 必要欄位：reportDraft、outputPath、artifactsSummary、reviewNeeded
- 降級行為：artifacts 中無法取得的資訊標記 `[待補充]`，不得憑空杜撰內容

## 驗收條件

- 0/1：是否依 reportType 跨讀設計、前端、品質、a11y 等可用來源域
- 0/1：缺資料段落是否標記 `[待補充]` 而非省略或杜撰
- 0/1：輸出是否明確標示為草稿，需人工審閱定稿

## 詳細說明

- 完整 I/O、來源域與產出流程：`SKILL-DETAIL.md`
