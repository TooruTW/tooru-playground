# GitHub awesome-copilot a11y 指導映射表

**目的**：整合 GitHub 官方 a11y.instructions.md 的 38+ 反模式到 DesignVault 工作流程  
**更新日期**：2026-06-23  
**狀態**：參考資訊（非強制）

> 本文檔列出 GitHub awesome-copilot 的所有反模式，對應 WCAG 2.2 AA，並註明 DesignVault 現有涵蓋情況與框架特定指導。

---

## 📊 對照表說明

| 欄位 | 說明 |
|------|------|
| **GitHub 反模式** | 編號與名稱（如 S1: Missing lang Attribute） |
| **嚴重度** | CRITICAL / IMPORTANT / SUGGESTION |
| **WCAG 2.2** | 對應的 WCAG 條文編號與等級 |
| **DesignVault 涵蓋** | ✓ 已涵蓋 / △ 部分涵蓋 / — 未涵蓋 |
| **位置** | 指向 DesignVault 檢查清單的位置 |
| **Vue 3 補充** | 若有框架特定實務，在此標註 |

---

## 1️⃣ 語義 HTML 反模式 (S1-S8)

### S1: Missing `lang` Attribute on `<html>`

| 屬性 | 值 |
|------|-----|
| **嚴重度** | CRITICAL |
| **WCAG 2.2** | 3.1.1 (A) — 網頁語言 |
| **DesignVault 涵蓋** | ✓ 已涵蓋 |
| **位置** | [checklist.md](./checklist.md) — 3.1.1 語言 |
| **Vue 3 補充** | 在 `app.vue` 或 `nuxt.config.ts` 中設定 `<html lang="zh-TW">` |
| **檢查方法** | `<html>` 標籤必須有 `lang` 屬性，台灣繁體設為 `zh-TW` |

---

### S2: Multiple `<h1>` Per Page

| 屬性 | 值 |
|------|-----|
| **嚴重度** | SUGGESTION |
| **WCAG 2.2** | 最佳實務（支援 1.3.1） |
| **DesignVault 涵蓋** | △ 部分涵蓋 |
| **位置** | [checklist.md](./checklist.md) — 標題層級 |
| **Vue 3 補充** | Nuxt 應用中，每個頁面組件應有唯一 `<h1>`；使用 `useSeoMeta()` 設定 |
| **台灣規範** | TW-04 中文排版要求單一 H1，符合網頁結構最佳實務 |
| **檢查方法** | 單頁應用路由變更時，確保新頁面有唯一 H1；避免 `<h1>` 多於一個 |

---

### S3: Heading Level Gap

| 屬性 | 值 |
|------|-----|
| **嚴重度** | IMPORTANT |
| **WCAG 2.2** | 1.3.1 (A) — 資訊與關連性 |
| **DesignVault 涵蓋** | ✓ 已涵蓋 |
| **位置** | [checklist.md](./checklist.md) — 1.3.1 標題層級 |
| **檢查方法** | 標題順序不可跳級（如 h1 → h3，跳過 h2）；Freego 自動檢查 |

---

### S4: Div Soup — No Landmark Elements

| 屬性 | 值 |
|------|-----|
| **嚴重度** | IMPORTANT |
| **WCAG 2.2** | 1.3.1 (A)、2.4.1 (A) — 越過區塊 |
| **DesignVault 涵蓋** | ✓ 已涵蓋 |
| **位置** | [checklist.md](./checklist.md) — 1.3.1 資訊與關連性 |
| **Vue 3 補充** | 使用語義元素：`<header>`、`<nav>`、`<main>`、`<footer>`、`<article>`、`<section>` |
| **檢查方法** | 確保 landmark 元素存在：`<header>` (logo/導覽)、`<nav>` (導覽列)、`<main>` (主內容)、`<footer>` (頁尾) |

---

### S5: Layout Tables Without `role="presentation"`

| 屬性 | 值 |
|------|-----|
| **嚴重度** | IMPORTANT |
| **WCAG 2.2** | 1.3.1 (A) — 資訊與關連性 |
| **DesignVault 涵蓋** | ✓ 已涵蓋 |
| **檢查方法** | 不應使用 `<table>` 做排版；若必需用表格做排版，加 `role="presentation"` |
| **建議** | 改用 CSS Grid 或 Flexbox |

---

### S6: Data Tables Without Headers

| 屬性 | 值 |
|------|-----|
| **嚴重度** | CRITICAL |
| **WCAG 2.2** | 1.3.1 (A) — 資訊與關連性 |
| **DesignVault 涵蓋** | ✓ 已涵蓋 |
| **位置** | [checklist.md](./checklist.md) — 1.3.1 表格結構 |
| **檢查方法** | 數據表必須有 `<thead>`、`<th scope="col">`、`<caption>` 或 `aria-label` |

---

### S7: Non-Descriptive Link Text

| 屬性 | 值 |
|------|-----|
| **嚴重度** | IMPORTANT |
| **WCAG 2.2** | 2.4.4 (A) — 連結目的 |
| **DesignVault 涵蓋** | ✓ 已涵蓋 |
| **位置** | [checklist.md](./checklist.md) — 2.4.4 連結目的 |
| **反例** | ❌ 「點擊這裡」「了解更多」「更多」 |
| **正例** | ✓ 「檢視定價方案」「下載 PDF 說明書」「取得更多詳情 - 產品 A」 |
| **檢查方法** | 連結文字應獨立就能理解目的 |

---

### S8: Interactive Elements Without Semantic HTML

| 屬性 | 值 |
|------|-----|
| **嚴重度** | CRITICAL |
| **WCAG 2.2** | 4.1.2 (A) — 名稱、角色、值 |
| **DesignVault 涵蓋** | ✓ 已涵蓋 |
| **位置** | [checklist.md](./checklist.md) — 2.1.1 鍵盤可操作 |
| **Vue 3 補充** | 使用 `<button>` 而非 `<div @click>`；若必需自訂，加 `role="button"` + `tabindex="0"` + `@keydown.enter` + `@keydown.space` |
| **檢查方法** | 互動元素必須是 native HTML（`<button>`、`<a>`、`<input>`）或有對應 ARIA role + 鍵盤事件 |

---

## 2️⃣ ARIA 反模式 (A1-A8)

### A1: Redundant ARIA on Native Elements

| 屬性 | 值 |
|------|-----|
| **嚴重度** | SUGGESTION |
| **WCAG 2.2** | ARIA Rule 2 — 不改變原生語義 |
| **DesignVault 涵蓋** | △ 部分涵蓋 |
| **位置** | [design-system-a11y.md](../SKILL.md) — ARIA 檢查 |
| **反例** | ❌ `<button role="button">`、`<nav role="navigation">`、`<a role="link">` |
| **正例** | ✓ `<button>`（已有 role="button"）、`<nav>`（已有 role="navigation"） |

---

### A2: `aria-hidden="true"` on Focusable Element

| 屬性 | 值 |
|------|-----|
| **嚴重度** | CRITICAL |
| **WCAG 2.2** | ARIA Rule 4 — 不在隱藏元素上放 focus |
| **DesignVault 涵蓋** | ✓ 已涵蓋 |
| **位置** | [checklist.md](./checklist.md) — 4.1.1 ARIA 使用 |
| **反例** | ❌ `<button aria-hidden="true">Close</button>`（仍可 focus 但對螢幕閱讀器隱藏） |
| **正例** | ✓ 用 `disabled` 或移除 `tabindex` 或使用 `inert` 屬性 |

---

### A3: Missing Required ARIA Properties

| 屬性 | 值 |
|------|-----|
| **嚴重度** | CRITICAL |
| **WCAG 2.2** | 4.1.2 (A) — 名稱、角色、值 |
| **DesignVault 涵蓋** | ✓ 已涵蓋 |
| **Vue 3 補充** | Tab 必須有 `aria-selected`；Combobox 必須有 `aria-expanded`、`aria-controls`；Slider 需 `aria-valuemin`、`aria-valuemax`、`aria-valuenow` |
| **檢查方法** | 每個 ARIA role 都有其必需的屬性；缺失時螢幕閱讀器會讀不到狀態 |

---

### A4: Invalid ARIA Role Values

| 屬性 | 值 |
|------|-----|
| **嚴重度** | CRITICAL |
| **WCAG 2.2** | 4.1.2 (A) — 名稱、角色、值 |
| **DesignVault 涵蓋** | △ 部分涵蓋 |
| **反例** | ❌ `role="input"`（無效）、`role="text"`（無效） |
| **正例** | ✓ `role="textbox"`、`role="combobox"` |
| **檢查方法** | 使用官方 ARIA role 列表驗證；無效 role 會被忽略 |

---

### A5: ARIA Where Native HTML Works

| 屬性 | 值 |
|------|-----|
| **嚴重度** | IMPORTANT |
| **WCAG 2.2** | ARIA Rule 1 — 優先原生 HTML |
| **DesignVault 涵蓋** | ✓ 已涵蓋 |
| **Vue 3 補充** | 使用 PrimeVue 內建元件（Checkbox、RadioButton 等）而非自訂 ARIA |
| **反例** | ❌ `<div role="checkbox" aria-checked="false">Accept terms</div>`（需手工管理 focus、鍵盤、狀態） |
| **正例** | ✓ `<input type="checkbox" /> Accept terms` 或 `<PCheckbox v-model="checked" />` |

---

### A6: Missing `aria-label` on Icon-Only Buttons

| 屬性 | 值 |
|------|-----|
| **嚴重度** | CRITICAL |
| **WCAG 2.2** | 4.1.2 (A) — 名稱、角色、值 |
| **DesignVault 涵蓋** | ✓ 已涵蓋 |
| **Vue 3 補充** | Icon 按鈕必須有 `aria-label`：`<button aria-label="Close dialog"><IconClose /></button>` |
| **檢查方法** | 螢幕閱讀器必須能讀到按鈕的目的；icon 本身無文字時，必須加 `aria-label` |

---

### A7: `role="presentation"` on Focusable Elements

| 屬性 | 值 |
|------|-----|
| **嚴重度** | IMPORTANT |
| **WCAG 2.2** | ARIA Rule 4 |
| **DesignVault 涵蓋** | △ 部分涵蓋 |
| **反例** | ❌ `<button role="presentation">Click me</button>`（瀏覽器會忽略 presentation role） |
| **正例** | ✓ 如果要隱藏角色，用 `aria-hidden="true"` 並確保元素不可 focus |

---

### A8: Missing Live Region for Dynamic Content

| 屬性 | 值 |
|------|-----|
| **嚴重度** | IMPORTANT |
| **WCAG 2.2** | 4.1.3 (AA) — 狀態訊息 |
| **DesignVault 涵蓋** | ✓ 已涵蓋 |
| **Vue 3 補充** | 動態內容（Toast、通知、錯誤訊息）需要 `role="status"` 或 `role="alert"` 或 `aria-live="polite"`/`"assertive"` |
| **檢查方法** | 螢幕閱讀器會自動宣告 live region 的變更 |
| **範例** | `<div role="status" aria-live="polite">Item saved successfully</div>` |

---

## 3️⃣ 鍵盤與焦點反模式 (K1-K7)

### K1: `onClick` Without `onKeyDown` on Non-Native Elements

| 屬性 | 值 |
|------|-----|
| **嚴重度** | CRITICAL |
| **WCAG 2.2** | 2.1.1 (A) — 鍵盤可操作 |
| **DesignVault 涵蓋** | ✓ 已涵蓋 |
| **Vue 3 補充** | 使用 `<button>` 而非 `<div @click>`；若必需自訂，加 `@keydown.enter` + `@keydown.space` |
| **反例** | ❌ `<div @click="handleClick">Submit</div>`（無法用 Enter/Space 啟動） |
| **正例** | ✓ `<button @click="handleClick">Submit</button>` 或 `<div role="button" @click @keydown.enter @keydown.space>` |

---

### K2: Positive `tabindex` Values

| 屬性 | 值 |
|------|-----|
| **嚴重度** | CRITICAL |
| **WCAG 2.2** | 2.4.3 (A) — 焦點順序 |
| **DesignVault 涵蓋** | ✓ 已涵蓋 |
| **位置** | [checklist.md](./checklist.md) — 2.4.3 焦點順序 |
| **反例** | ❌ `tabindex="1"` 或 `tabindex="5"`（打亂 DOM 順序） |
| **正例** | ✓ `tabindex="0"`（加入 tab 順序）或 `tabindex="-1"`（移除但可程式化 focus） |
| **規則** | 不可使用正整數 tabindex；應靠 DOM 順序管理焦點流 |

---

### K3: Focus Trap Without Escape

| 屬性 | 值 |
|------|-----|
| **嚴重度** | CRITICAL |
| **WCAG 2.2** | 2.1.2 (A) — 無鍵盤困陷 |
| **DesignVault 涵蓋** | ✓ 已涵蓋 |
| **Vue 3 補充** | 使用原生 `<dialog>` 元素（自動焦點困陷 + Esc 關閉）；若自訂 modal，用 `cdkTrapFocus` 或手工實現焦點循環 + Esc 監聽 |
| **檢查方法** | Modal 打開時，Tab 鍵應在 modal 內循環；Esc 應關閉 modal；焦點應返回觸發元素 |

---

### K4: Missing Skip Link

| 屬性 | 值 |
|------|-----|
| **嚴重度** | IMPORTANT |
| **WCAG 2.2** | 2.4.1 (A) — 越過區塊 |
| **DesignVault 涵蓋** | ✓ 已涵蓋 |
| **位置** | [checklist.md](./checklist.md) — 2.4.1 略過區塊 |
| **實作** | 在 `<body>` 頂部加 `<a href="#main-content" class="skip-link">Skip to main content</a>` |
| **样式** | `position: absolute; top: -40px;` + `:focus { top: 0; }` 以隱藏但 focus 時顯示 |

---

### K5: `outline: none` Without Replacement

| 屬性 | 值 |
|------|-----|
| **嚴重度** | CRITICAL |
| **WCAG 2.2** | 2.4.7 (AA) — 焦點可見 |
| **DesignVault 涵蓋** | ✓ 已涵蓋 |
| **位置** | [design-system-a11y.md](../SKILL.md) — 焦點指示器 |
| **反例** | ❌ `outline: none` 或 `outline: 0` 無替代品（無焦點指示器） |
| **正例** | ✓ `button:focus-visible { outline: 2px solid #005fcc; outline-offset: 2px; }` |
| **Vue 3** | 全局樣式中加入焦點樣式；避免移除預設 outline |

---

### K6: Mouse-Only Interactions

| 屬性 | 值 |
|------|-----|
| **嚴重度** | IMPORTANT |
| **WCAG 2.2** | 2.1.1 (A) — 鍵盤可操作 |
| **DesignVault 涵蓋** | △ 部分涵蓋 |
| **Vue 3 補充** | Hover 效果必須搭配 Focus 效果：`@mouseenter` + `@focus` / `@mouseleave` + `@blur` |
| **反例** | ❌ 只有 `:hover` 沒有 `:focus` 或 `@keydown` |
| **正例** | ✓ `.button:hover, .button:focus { /* same style */ }` 或使用 Vue 計算屬性統一處理 |

---

### K7: Focus Not Returned After Custom Modal Close

| 屬性 | 值 |
|------|-----|
| **嚴重度** | IMPORTANT |
| **WCAG 2.2** | 2.4.3 (A) — 焦點順序 |
| **DesignVault 涵蓋** | △ 部分涵蓋 |
| **Vue 3 補充** | 自訂 Modal 關閉時，呼叫 `triggerElement.focus()` 或最佳邏輯位置 |
| **實作** | 存儲觸發按鈕的 ref，Modal close 時呼叫 `ref.value?.focus()` |

---

## 4️⃣ 表單反模式 (F1-F6)

### F1: Input Without Associated Label

| 屬性 | 值 |
|------|-----|
| **嚴重度** | CRITICAL |
| **WCAG 2.2** | 1.3.1 (A)、3.3.2 (A) |
| **DesignVault 涵蓋** | ✓ 已涵蓋 |
| **位置** | [checklist.md](./checklist.md) — 3.3.2 標籤或指示 |
| **Vue 3 補充** | PrimeVue: `<p-inputText>`；使用 `<label for="input-id">` 或 `aria-label` 或 PrimeVue 的 `label` prop |
| **正例** | `<label for="email">Email</label><input id="email" type="email" />` |

---

### F2: Error Messages Not Linked to Input

| 屬性 | 值 |
|------|-----|
| **嚴重度** | CRITICAL |
| **WCAG 2.2** | 3.3.1 (A) — 錯誤識別 |
| **DesignVault 涵蓋** | ✓ 已涵蓋 |
| **位置** | [checklist.md](./checklist.md) — 3.3.1 錯誤識別 |
| **Vue 3 補充** | 使用 `aria-describedby` 連結錯誤訊息；PrimeVue InputText 有內建錯誤狀態 + helper text 支援 |
| **實作** | `<input id="email" aria-describedby="email-error" aria-invalid="true" /><span id="email-error">Invalid email</span>` |

---

### F3: Required Field Indicated Only by Color or `*`

| 屬性 | 值 |
|------|-----|
| **嚴重度** | IMPORTANT |
| **WCAG 2.2** | 3.3.2 (A)、1.4.1 (A) |
| **DesignVault 涵蓋** | ✓ 已涵蓋 |
| **位置** | [checklist.md](./checklist.md) — 3.3.2 標籤或指示 |
| **Vue 3 補充** | HTML `required` + `aria-required="true"`；`*` 用 `aria-hidden="true"` 裝飾 |
| **實作** | `<input required aria-required="true" /><label>Name <span aria-hidden="true">*</span></label>` |

---

### F4: No Error Summary or Focus on First Error

| 屬性 | 值 |
|------|-----|
| **嚴重度** | IMPORTANT |
| **WCAG 2.2** | 3.3.1 (A) — 錯誤識別 |
| **DesignVault 涵蓋** | △ 部分涵蓋 |
| **Vue 3 補充** | 表單提交失敗時，focus 第一個錯誤欄位或顯示錯誤總結 + focus 到該區域 |
| **實作** | 驗證失敗時，`this.$refs.firstErrorField.focus()` |

---

### F5: CAPTCHA Without Accessible Alternative

| 屬性 | 值 |
|------|-----|
| **嚴重度** | IMPORTANT |
| **WCAG 2.2** | 3.3.8 (AA) — 無障礙驗證 |
| **DesignVault 涵蓋** | △ 部分涵蓋 |
| **位置** | [checklist.md](./checklist.md) — 1.1.1 非文字內容 (台灣實務) |
| **Vue 3 補充** | 避免圖片謎題 CAPTCHA；使用 reCAPTCHA v3（無感知）、hCaptcha accessibility mode、或語音驗證碼替代 |
| **禁止** | ❌ 禁止密碼欄位使用 `autocomplete="off"` 或 JavaScript 防貼上（違反 3.3.8） |

---

### F6: Placeholder as Label

| 屬性 | 值 |
|------|-----|
| **嚴重度** | IMPORTANT |
| **WCAG 2.2** | 3.3.2 (A) — 標籤或指示 |
| **DesignVault 涵蓋** | ✓ 已涵蓋 |
| **位置** | [checklist.md](./checklist.md) — 3.3.2 標籤或指示 |
| **規則** | placeholder 是提示而非標籤；必須同時有 `<label>` 或 `aria-label` |
| **反例** | ❌ `<input placeholder="Email address" />` (缺 label) |
| **正例** | ✓ `<label for="email">Email</label><input id="email" placeholder="name@example.com" />` |

---

## 5️⃣ 視覺與色彩反模式 (V1-V5)

### V1: Insufficient Text Contrast

| 屬性 | 值 |
|------|-----|
| **嚴重度** | CRITICAL |
| **WCAG 2.2** | 1.4.3 (AA) — 對比（最低） |
| **DesignVault 涵蓋** | ✓ 已涵蓋 |
| **位置** | [checklist.md](./checklist.md) — 1.4.3 對比（最低）、[design-system-a11y.md](../SKILL.md) — 色彩對比度 |
| **標準** | 一般文字 ≥ 4.5:1；大字（≥18pt 或 ≥14pt 粗體）≥ 3:1 |
| **Vue 3** | 使用 Tailwind CSS 中 DesignVault 預定義的色彩 token（見 `src/styles/tokens.css`）；避免淺灰文字 |
| **工具** | WebAIM Contrast Checker、Stark plugin |

---

### V2: Information Conveyed by Color Alone

| 屬性 | 值 |
|------|-----|
| **嚴重度** | CRITICAL |
| **WCAG 2.2** | 1.4.1 (A) — 色彩的使用 |
| **DesignVault 涵蓋** | ✓ 已涵蓋 |
| **位置** | [checklist.md](./checklist.md) — 1.4.1 色彩的使用 |
| **規則** | 錯誤/成功狀態除紅/綠色外，需加 icon、文字、邊框或圖案 |
| **範例** | ❌ 只用紅色表示錯誤；✓ 紅色 + ⚠️ icon + 錯誤文本 |

---

### V3: Fixed Font Sizes Preventing Resize

| 屬性 | 值 |
|------|-----|
| **嚴重度** | IMPORTANT |
| **WCAG 2.2** | 1.4.4 (AA) — 調整文字大小 |
| **DesignVault 涵蓋** | ✓ 已涵蓋 |
| **位置** | [checklist.md](./checklist.md) — 1.4.4 調整文字大小 |
| **規則** | 內容字體用 `rem` 或 `em`；避免固定 `px`（除了 root） |
| **Vue 3** | Tailwind 優先；若需自訂大小，用 `text-sm`（`0.875rem`）等工具類；不要硬編碼 `font-size: 14px` |

---

### V4: Content Not Reflowing at 320px

| 屬性 | 值 |
|------|-----|
| **嚴重度** | IMPORTANT |
| **WCAG 2.2** | 1.4.10 (AA) — 重新排列 |
| **DesignVault 涵蓋** | ✓ 已涵蓋 |
| **位置** | [checklist.md](./checklist.md) — 1.4.10 重新排列 |
| **規則** | 320px 寬度下內容應重新排列，無需水平捲動 |
| **Vue 3** | 使用 Tailwind 響應式類（`sm:`、`md:`、`lg:`）；避免固定寬度容器；測試於 320px 寬度 |

---

### V5: Animation Without `prefers-reduced-motion`

| 屬性 | 值 |
|------|-----|
| **嚴重度** | SUGGESTION |
| **WCAG 2.2** | 2.3.3 (AAA) — 閃爍或動畫 |
| **DesignVault 涵蓋** | △ 部分涵蓋 |
| **Vue 3 補充** | 非必要動畫應遵守 `prefers-reduced-motion` 媒體查詢 |
| **實作** | `@media (prefers-reduced-motion: no-preference) { .card { transition: transform 0.3s; } }` |
| **GSAP** | DesignVault 使用 GSAP；建議在初始化時檢查 `matchMedia('(prefers-reduced-motion: reduce)').matches` |

---

## 6️⃣ 媒體反模式 (D1-D4)

### D1: Informational Image Without Alt Text

| 屬性 | 值 |
|------|-----|
| **嚴重度** | CRITICAL |
| **WCAG 2.2** | 1.1.1 (A) — 非文字內容 |
| **DesignVault 涵蓋** | ✓ 已涵蓋 |
| **位置** | [checklist.md](./checklist.md) — 1.1.1 非文字內容 |
| **規則** | 所有 `<img>` 必須有 `alt`；裝飾性圖用 `alt=""`；Freego 自動檢查 |
| **Vue 3** | 對於動態圖片，應計算 alt 文本：`<img :alt="imageTitle" :src="imageSrc" />` |

---

### D2: Decorative Image with Non-Empty Alt

| 屬性 | 值 |
|------|-----|
| **嚴重度** | SUGGESTION |
| **WCAG 2.2** | 1.1.1 (A) — 非文字內容 |
| **DesignVault 涵蓋** | ✓ 已涵蓋 |
| **規則** | 裝飾性圖用 `alt=""`；SVG icon 用 `aria-hidden="true"` |
| **Vue 3** | Icon 元件：`<IconClose aria-hidden="true" />` 或 `<img alt="" src="decoration.svg" />` |

---

### D3: Video Without Captions

| 屬性 | 值 |
|------|-----|
| **嚴重度** | CRITICAL |
| **WCAG 2.2** | 1.2.2 (A) — 字幕（預錄）|
| **DesignVault 涵蓋** | ✓ 已涵蓋 |
| **位置** | [checklist.md](./checklist.md) — 1.2.2 字幕（預錄）|
| **規則** | 預錄影片必須有同步字幕；使用 `<video>` + `<track kind="captions">` |
| **格式** | VTT（`.vtt`） 或 SRT 格式的字幕檔 |

---

### D4: Audio/Video Autoplay

| 屬性 | 值 |
|------|-----|
| **嚴重度** | IMPORTANT |
| **WCAG 2.2** | 1.4.2 (A) — 音訊控制 |
| **DesignVault 涵蓋** | ✓ 已涵蓋 |
| **位置** | [checklist.md](./checklist.md) — 1.4.2 音訊控制 |
| **規則** | 音訊永遠不可自動播放；視訊自動播放必須靜音 + 有控制項 |
| **反例** | ❌ `<video autoplay src="..." />` |
| **正例** | ✓ `<video controls muted src="..." />` (若需自動播放) |

---

## 7️⃣ 框架特定：React / Next.js (RX1-RX4)

> **注意**：DesignVault 使用 Vue 3，此區段為參考。若有 React 專案應用，參考此章節。

### RX1: Missing `htmlFor` on `<label>`

| 屬性 | 值 |
|------|-----|
| **嚴重度** | IMPORTANT |
| **WCAG 2.2** | 1.3.1 (A)、3.3.2 (A) |
| **React 特定** | JSX 中應用 `htmlFor` 而非 HTML 的 `for` |
| **反例** | ❌ `<label for="input">` (HTML 語法在 JSX 中不起作用) |
| **正例** | ✓ `<label htmlFor="input">Email</label>` |

---

### RX2: SPA Route Change Without Focus Management

| 屬性 | 值 |
|------|-----|
| **嚴重度** | IMPORTANT |
| **WCAG 2.2** | 4.1.3 (AA) — 狀態訊息 |
| **React 特定** | SPA 路由變更後，焦點應移至主 heading 或宣告新頁面標題 |
| **實作** | Next.js 13+ 有內建 route announcer；確保每頁有唯一 `<title>` |

---

### RX3: Fragment Root Causing Focus Loss on Re-render

| 屬性 | 值 |
|------|-----|
| **嚴重度** | SUGGESTION |
| **WCAG 2.2** | 2.4.3 (A) — 焦點順序 |
| **React 特定** | 使用 `<>...</>` Fragment 搭配條件式渲染會破壞 DOM，造成焦點遺失 |
| **解決** | 使用 `key` prop 保留 DOM identity；或用 `useRef` + `useEffect` 手工復原焦點 |

---

### RX4: Injected HTML Without ARIA Consideration

| 屬性 | 值 |
|------|-----|
| **嚴重度** | IMPORTANT |
| **WCAG 2.2** | 1.3.1 (A) — 資訊與關連性 |
| **React 特定** | 渲染富文本或 CMS 內容前，應驗證 heading 層級、alt 文本、ARIA 結構 |
| **工具** | DOMPurify（清淨）+ axe DevTools（驗證） |

---

## 8️⃣ 框架特定：Angular (NG1-NG4)

> **注意**：DesignVault 使用 Vue 3。此區段為參考。若有 Angular 應用，參考此章節。

### NG1: `(click)` on `<div>` Without Role and Keyboard Support

| 屬性 | 值 |
|------|-----|
| **嚴重度** | CRITICAL |
| **WCAG 2.2** | 2.1.1 (A)、4.1.2 (A) |
| **Angular 特定** | 改用 `<button>` 或加 `role="button"` + `tabindex="0"` + `(keydown.enter)` + `(keydown.space)` |
| **反例** | ❌ `<div (click)="handleClick()">Submit</div>` |
| **正例** | ✓ `<button (click)="handleClick()">Submit</button>` |

---

### NG2: Missing `cdkTrapFocus` in Modal Components

| 屬性 | 值 |
|------|-----|
| **嚴重度** | IMPORTANT |
| **WCAG 2.2** | 2.1.2 (A) — 無鍵盤困陷 |
| **Angular 特定** | CDK 提供 `cdkTrapFocus` 指令進行焦點困陷；`Dialog` service 自動處理 |
| **實作** | `<div class="modal" cdkTrapFocus>...</div>` |

---

### NG3: Route Change Without LiveAnnouncer

| 屬性 | 值 |
|------|-----|
| **嚴重度** | IMPORTANT |
| **WCAG 2.2** | 4.1.3 (AA) — 狀態訊息 |
| **Angular 特定** | 路由變更時，使用 Angular CDK 的 `LiveAnnouncer` 宣告新頁面標題 |
| **實作** | `this.liveAnnouncer.announce(this.titleService.getTitle(), 'polite')` |

---

### NG4: Template-Driven Forms Without Accessible Validation

| 屬性 | 值 |
|------|-----|
| **嚴重度** | IMPORTANT |
| **WCAG 2.2** | 3.3.1 (A)、3.3.3 (AA) |
| **Angular 特定** | 表單驗證應綁定 `[attr.aria-invalid]` 和 `[attr.aria-describedby]` |
| **實作** | `<input [attr.aria-invalid]="form.invalid" [attr.aria-describedby]="errorId" />` |

---

## 9️⃣ 框架特定：Vue (VU1-VU3) ⭐ 重點

> **DesignVault 使用 Vue 3 Composition API**。此區段為重點。

### VU1: `@click` on Non-Interactive Element Without Role and Keyboard

| 屬性 | 值 |
|------|-----|
| **嚴重度** | CRITICAL |
| **WCAG 2.2** | 2.1.1 (A)、4.1.2 (A) |
| **DesignVault 涵蓋** | ✓ 已涵蓋 |
| **Vue 3 補充** | 使用原生 `<button>` 或 PrimeVue `<p-button>` 而非自訂 `<div @click>` |
| **反例** | ❌ `<div @click="handleClick">Click me</div>`（無法用 Enter/Space 啟動） |
| **正例** | ✓ `<button @click="handleClick">Click me</button>` 或 `<p-button @click="handleClick" />` |
| **自訂** | 若必需自訂，加 `role="button"` + `tabindex="0"` + `@keydown.enter` + `@keydown.space.prevent` |

```vue
<!-- 正確做法 -->
<template>
  <button @click="handleAction" @keydown.enter="handleAction" @keydown.space="handleAction">
    Click me
  </button>
</template>
```

---

### VU2: `v-if` Toggle Without Focus Management

| 屬性 | 值 |
|------|-----|
| **嚴重度** | IMPORTANT |
| **WCAG 2.2** | 2.4.3 (A) — 焦點順序 |
| **DesignVault 涵蓋** | △ 部分涵蓋 |
| **Vue 3 補充** | 使用 `v-if` 切換內容時，需要用 `nextTick` 手工復原焦點 |

```vue
<script setup>
import { ref, watch, nextTick } from 'vue'

const showPanel = ref(false)
const panelRef = ref(null)

watch(showPanel, async (val) => {
  if (val) {
    await nextTick()
    panelRef.value?.focus()
  }
})
</script>

<template>
  <div v-if="showPanel" ref="panelRef" tabindex="-1">
    Panel content
  </div>
</template>
```

---

### VU3: `v-html` Injecting Content Without Accessible Structure

| 屬性 | 值 |
|------|-----|
| **嚴重度** | IMPORTANT |
| **WCAG 2.2** | 1.3.1 (A) — 資訊與關連性 |
| **DesignVault 涵蓋** | △ 部分涵蓋 |
| **Vue 3 補充** | 渲染使用者或 CMS 內容前，應清淨和驗證 HTML structure（heading 層級、alt 文本等） |

```vue
<script setup>
import DOMPurify from 'dompurify'

const userContent = '<h2>Title</h2><p>Content</p>'

// 清淨 HTML
const sanitized = DOMPurify.sanitize(userContent, {
  ALLOWED_TAGS: ['h1', 'h2', 'h3', 'p', 'a', 'img'],
  ALLOWED_ATTR: ['href', 'alt', 'src']
})
</script>

<template>
  <div v-html="sanitized" />
</template>
```

---

## 🔄 映射總結表

| 類別 | 項目數 | DesignVault 涵蓋 | 備註 |
|------|--------|------------------|------|
| **S** (語義 HTML) | 8 | ✓ 7/8 涵蓋 | S5 可選（建議用 CSS Grid） |
| **A** (ARIA) | 8 | ✓ 6/8 涵蓋 | A4、A7 補充規則檢查 |
| **K** (鍵盤) | 7 | ✓ 6/7 涵蓋 | K7 需手工焦點管理 |
| **F** (表單) | 6 | ✓ 5/6 涵蓋 | F4 需自訂實作 |
| **V** (視覺) | 5 | ✓ 5/5 涵蓋 | — |
| **D** (媒體) | 4 | ✓ 4/4 涵蓋 | — |
| **RX** (React) | 4 | — 參考 | DesignVault 不用 React |
| **NG** (Angular) | 4 | — 參考 | DesignVault 不用 Angular |
| **VU** (Vue) | 3 | ✓ 2/3 涵蓋 | VU3 需 DOMPurify 補充 |
| **合計** | 49 | ✓ 42/46 涵蓋 | ~91% 涵蓋率 |

---

## 📚 參考資源

- [GitHub awesome-copilot a11y.instructions.md](https://github.com/github/awesome-copilot/blob/main/instructions/a11y.instructions.md)
- [DesignVault a11y SKILL](../SKILL.md)
- [WCAG 2.2 官方文件](https://www.w3.org/WAI/WCAG22/quickref/)
- [ARIA Authoring Practices Guide](https://www.w3.org/WAI/ARIA/apg/)
- [MDN Web Docs - Accessibility](https://developer.mozilla.org/en-US/docs/Web/Accessibility)

---

**最後更新**：2026-06-23  
**維護者**：@Anonymous  
**版本**：1.0
