---
name: icon-generator
description: 產出 Lucide 風格（24px 畫布、2px 圓頭線、圓角與 2px 間距規則）的新 icon SVG，經自動驗證後可直接建成 Figma 元件（figma-console）或輸出對照預覽頁。使用者要「補一顆 Lucide 沒有的 icon」「把網路上的 icon 轉成我們的風格」「畫一個某主題的 icon 放進 Figma」時使用；只要找現成 icon 時改查 lucide.dev。
---

# icon-generator

把 icon 概念（文字描述或參考圖）畫成能和 Lucide 原生 icon 混用的 SVG，驗證後輸出到檔案、Figma 元件或對照預覽頁。

## 觸發時機

- 專案用 Lucide，但需要的 icon 在 lucide.dev 與 Lucide Lab 都找不到
- 使用者提供網路上的 icon 或草圖，要求轉成同一套線性風格
- 既有 Lucide icon 需要加修飾符的變體（如 `receipt-check`、`tractor-off`）
- 要求把新 icon 直接建成 Figma 元件，或一次補齊一組主題 icon

## 輸入契約

- concepts: array<{ name?: kebab-case, meaning: string, reference?: 圖片或 SVG }>，required，1–12 個
- targets: array<enum(files / figma / preview)>，optional，預設 `files`；提到 Figma 時加入 `figma`
- outputDir: path，optional；未指定時用呼叫所在 repo 的 `output/icon-generator/<YYYY-MM-DD>-<slug>/`
- figma: { file?: string, page?: string, size?: 16 / 20 / 24 }，optional；`figma` 目標必填 page，size 未指定時沿用該檔既有 icon 尺寸

## 輸出契約

- files：每個概念一個 `<name>.svg` 與一份 `icons.json`（name/label/metaphor/refs）
- figma：指定頁面的 `icon-generator` Section 內，每個 icon 一個 component（單一 Vector、圓頭圓角 stroke、constraints SCALE），名稱 `icons / generated / <name>`
- preview：`preview.html` 並排對照頁
- 降級行為：已有同名或同義 Lucide icon 時不畫，回報現成名稱；Figma 未連線或沒指定頁面時只輸出 files 並說明原因；同名 component 已存在時略過不覆寫

## 執行步驟

1. 搜尋 Lucide 與 Lucide Lab，確認沒有現成 icon 或可加修飾符的基底
2. 為每個概念寫一句隱喻與 2–4 個參考 Lucide icon，依 SKILL-DETAIL.md 的規則與慣用寫法畫 SVG
3. 執行 `node scripts/validate-icon.js <outputDir>`，修到 error 為 0，並對照誤讀陷阱表自查
4. figma：先讀目標檔既有 icon 的尺寸、線寬與命名，再用 `node scripts/build-figma-code.js <outputDir> --page <頁面>` 產生程式碼交給 `figma_execute`，截圖確認
5. preview：執行 `node scripts/build-preview.js --icons <outputDir> --out <outputDir>/preview.html`
6. 回報每個 icon 的驗證結果、Figma node id 與「需設計師微調」清單

## 驗收條件

- 0/1：每個 SVG 通過 `validate-icon.js`（errors 為空）
- 0/1：每個 icon 在 `icons.json` 都有 metaphor 與至少 2 個 refs
- 0/1：figma 目標的每個 component 都在 Section 內，且已截圖確認，沒有覆寫既有 component
- 0/1：未重畫 Lucide 已有的 icon（步驟 1 有記錄搜尋結果）

## 詳細說明

- 規則全文、SVG 模板、慣用寫法、誤讀陷阱、Figma 推送細節、錯誤格式與除錯流程見 SKILL-DETAIL.md
