---
name: vue-development
description: |
  Vue 開發任務（建立/修改 .vue 元件、Vue 頁面、修復 Vue 前端問題、HTML 轉 Vue）
  的強制載入入口。符合條件時讀 SKILL-DETAIL.md，套用元件結構、PrimeVue／Tailwind、
  無障礙、測試與 lint/build 規則；後續規則也集中於該檔。
caller: la-implementer
metadata:
  version: "1.1"
---

## 觸發時機

1. 建立或修改 `.vue` 元件
2. 建立或修改 Vue 頁面
3. 修復 Vue 前端問題
4. 將靜態 HTML 雛形轉換為 Vue 結構

不適用（不得觸發）：純查詢 Vue 概念／語法、非 Vue 的 HTML／Nunjucks 任務、僅調整 PrimeVue theme preset。

## 輸入契約

- 無額外必填欄位；輸入為目前任務描述與目標檔案（`.vue` 元件/頁面路徑，或待轉換的 HTML 來源）

## 輸出契約

- 本入口不另定交付格式；符合條件的任務須依 `SKILL-DETAIL.md` 的規則與驗收要求執行
- 降級行為：任務不屬於上述四類適用範圍時，SHALL NOT 載入本 skill

## 執行步驟

1. 判斷任務是否屬於四類適用範圍之一；不屬於則不載入本 skill，流程結束。
2. 屬於適用範圍時，讀 `SKILL-DETAIL.md`，依其元件、狀態、無障礙與驗收規則執行。
3. 需要 PrimeVue 或 Tailwind 專用規則時，依 `SKILL-DETAIL.md` 的適用條件載入對應 skill；不在本入口複寫細則。

## 驗收條件

- 0/1：適用範圍任務是否正確載入本 skill
- 0/1：不適用範圍任務是否未載入本 skill
- 0/1：符合條件時是否讀取並遵守 `SKILL-DETAIL.md`，且未在 canonical／adapter 的 `SKILL.md` 重複撰寫細則

## 詳細說明

完整規則與後續 Vue 規則插入點：見 `SKILL-DETAIL.md`。
