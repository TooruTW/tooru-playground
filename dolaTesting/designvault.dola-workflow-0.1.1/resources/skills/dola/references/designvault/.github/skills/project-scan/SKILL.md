---
name: project-scan
description: 掃描既有專案設計模式，產出 design.md 供 design agent 延伸使用。舊有專案延伸前觸發。
caller: la-design
---

# project-scan

廣域掃描既有專案的設計與實作模式，輸出 `design.md` 供後續設計延伸使用。

## 何時用

- 剛接手舊案，沒有完整設計文件
- 要先理解現有設計模式，再延伸新頁面

## 快速判斷

- 掃描面向：色彩、排版、間距、元件、互動、RWD
- 輸出：`design.md`
- 有既有 Figma 稿時，改走 `la-design` 審查模式
- 已知模式只要補一頁時，改用 `page-generator`

## 輸入契約

- `projectPath`: `string`，required；專案根目錄
- `includeComponents`: `boolean`，optional；是否掃描現有組件（預設 true）
- `scanDepth`: `number`，optional；掃描深度（預設 3）

## 輸出契約

- 格式：`design.md`（Markdown）
- 必要欄位：色彩系統、排版系統、間距系統、元件清單、互動慣例、RWD 慣例、延伸建議七個章節缺一不可
- 降級行為：專案路徑不含程式碼或設計檔案時，回報「無法掃描，缺少可分析內容」，不產出空白 design.md

## 驗收條件

- 0/1：`design.md` 是否包含七個必要章節
- 0/1：是否明確標示輸出路徑
- 0/1：無可分析內容時是否回報，而非產出空殼文件

## 詳細說明

- 完整掃描範圍、`design.md` 格式與與 `page-generator` 邊界：`SKILL-DETAIL.md`
