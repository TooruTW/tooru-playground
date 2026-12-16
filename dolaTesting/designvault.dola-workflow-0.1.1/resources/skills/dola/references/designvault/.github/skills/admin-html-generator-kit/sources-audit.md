# Sources Audit

本文件盤點兩個既有來源，作為後續建立 SA 單檔規格的依據。原始來源只讀取與引用，不直接修改。

## 來源一：.github/provenance/admin-html/component-list-SA

### component-list-SA 可保留內容

- `src/config/primevue/backStage/tokens.js`：後台主色、輔色、灰階、狀態色、border、shadow、focus ring。
- `src/config/primevue/backStage/components.js`：PrimeVue 元件層級的按鈕、表格、頁籤、標籤、對話框等樣式規則。
- `src/config/primevue/typography.js`：字體、字級、行高。
- `src/assets/styles/global.css`：表單、區塊容器、grid toolbar、日期區間等共用樣式。
- `src/assets/styles/primevue-custom.css`：PrimeVue 無法透過 preset 設定的 override。
- `src/assets/styles/backstage.css`：後台表單高度、Dialog 細節。
- `src/components/ComponentList.vue`：元件展示清單。
- `src/components/TraceProductShipmentPage.vue`：實際後台頁面組裝模式。
- `src/components/NavBar` 與 `src/components/sidebar`：後台 shell 元件來源。

### component-list-SA 來源定位

- 此來源是公版設計稿切版檔，應作為 `admin-html-generator-kit` 的主要設計基底。
- token、字級、圓角、陰影、按鈕、表格、頁籤、標籤、表單、Dialog、shell 與實際頁面組裝，均應優先由此來源轉成單檔 HTML/CSS 規格。

### component-list-SA 不適合直接給 SA 的內容

- `node_modules`。
- `dist`。
- `package-lock.json`。
- Vite、Vue、PrimeVue 專案設定。
- Vue SFC 原始碼本身。
- PrimeVue preset 原始設定，除非已轉成 HTML/CSS 可用規格。

### component-list-SA 建議用途

- 作為唯一設計 token 的主要來源。
- 將 PrimeVue token 轉成單檔 HTML 可用的 CSS variables。
- 將 Vue 元件與頁面組裝模式轉寫成一般 HTML 元件範本與頁型範本。
- 作為規格檔中的「設計系統、元件樣式、真實後台頁組裝規則」來源。

## 來源二：.github/provenance/admin-html/demo-html-admin-reference

### demo-html-admin-reference 可保留內容

- 單檔 HTML reference：`references/tender-admin-reference.html`。
- 已整理的後台節點：頁框、字級、色彩、頁首、篩選區、欄位控制、進階查詢、工具列、表格、頁籤、區塊標題、狀態徽章、分頁、空狀態。
- 接近 SA 目標的單檔 HTML / Tailwind / Alpine 參考形式。
- 可作為 AI 生成單檔 HTML 時的輸出形式輔助來源。

### demo-html-admin-reference 重複內容

- 按鈕、表格、頁籤、狀態標籤、側欄、上方列等，與 `component-list-SA` 的 PrimeVue 元件展示重疊。
- 色彩、圓角、陰影與基礎排版，與 `component-list-SA` 的 token 與 CSS override 重疊。

### demo-html-admin-reference 衝突內容

- 此來源使用 Tailwind class 與 HSL CSS variables。
- `component-list-SA` 使用 PrimeVue theme token、CSS variables 與 Vue SFC 實作。
- 色彩命名、變數命名、元件狀態命名不同，若直接混用會導致 AI 產出不一致。
- `SKILL.md` 與 `SKILL-DETAIL.md` 目前有編碼亂碼問題，不適合直接給 SA 使用。

### demo-html-admin-reference 不適合直接給 SA 的內容

- skill 內部 metadata 與 caller 設定。
- 編碼亂碼的說明文件。
- 太長且包含展示用途的 reference HTML 原文。
- Tailwind / Alpine 的技術細節，除非已轉成 SA 可理解的生成規則。

### demo-html-admin-reference 建議用途

- 作為 HTML 頁面結構與節點拆解的輔助參考。
- 輔助抽出可轉譯的頁型節點與元件 HTML 片段，但不得覆蓋 `component-list-SA` 的公版切版規則。
- 作為 `admin-html-generation-spec.md` 的單檔 HTML 呈現方式輔助來源；頁框、頁型與元件範本仍以 `component-list-SA` 轉譯為準。

## 初步唯一規格策略

- 設計 token、元件狀態、頁面組裝與 shell 優先參考 `.github/provenance/admin-html/component-list-SA`，因為它是公版設計稿切版檔。
- `demo-html-admin-reference` 只作為舊版單檔 demo 輔助參考，協助把公版切版規則轉成可貼給 AI 的結構與元件節點；預設正式輸出仍應回到 `output/demo/YYYY-MM-DD/` 的外部資產模式。
- 最終 SA 規格不暴露 Vue、PrimeVue、Vite、node_modules、dist。
- 最終產出要求 AI 預設輸出 `output/demo/YYYY-MM-DD/` 專案結構，並使用規格內定義的 CSS variables、元件片段與頁型模式；除非使用者明確要求單一可攜式 demo，否則不得回退成單一 HTML 內嵌全部 CSS / JavaScript。

## 後續待處理

- 統一 CSS variable 命名。
- 建立 base HTML shell。
- 建立元件 catalog。
- 建立 list / form / detail / dashboard / workflow 頁型規則。
- 建立 SA 需求輸入模板。
- 建立 AI 自檢清單。
