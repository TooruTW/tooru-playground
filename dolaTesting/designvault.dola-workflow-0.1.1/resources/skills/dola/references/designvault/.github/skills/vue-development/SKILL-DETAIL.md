# vue-development 完整規則

**Last Updated:** 2026-10-16

本檔是 `vue-development` skill 的完整規則來源，`SKILL.md` 只放快速參考與觸發判斷。canonical 與 Codex adapter（`.agents/skills/vue-development/`）都只指向 `SKILL.md`，`SKILL.md` 再指向本檔；新增規則只需寫在本檔一處，不需要在 canonical、adapter 兩份 `SKILL.md` 之間重複維護。

規格權威來源：`openspec/specs/vue-component-placement/spec.md`（本檔為其可執行摘要，兩者矛盾時以 spec 為準）。

## 元件放置：頁面就近放置為預設，已證實可共用才提升

核心原則：先在頁面旁邊；具備已證實的跨頁價值與獨立介面，才升級到共用元件。

- **頁面專屬元件就近放置**：只服務單一頁面、路由或頁面工作流程的元件，SHALL 放在該頁面目錄下的 `components/` 子目錄，並與相關型別、composable、測試、Storybook story 盡可能就近放置。
  - 例：`MemberFilterPanel.vue` 只被會員列表頁使用 → 放 `src/pages/member-list/components/MemberFilterPanel.vue`，SHALL NOT 放 `src/components/`。
- **共用元件的提升門檻**：元件只有符合下列任一條件才可放入 `src/components/`：(1) 已被至少兩個相互獨立的頁面使用；或 (2) 已明確確認為全站 layout、設計系統或基礎元件。且元件不得依賴特定頁面的路由、store、service 或資料模型；可變行為 SHALL 透過明確的 props、emits 或 slots 表達。
  - 例（可提升）：同一元件被兩個獨立頁面使用，且都能以一致的 props/emits/slots 滿足 → MAY 移至 `src/components/`。
  - 例（不可提升）：兩頁面 UI 相似但資料模型、權限或互動流程不同，只能靠多個布林 props、模式旗標或頁面分支共用 → SHALL 保留在各自頁面目錄，SHALL NOT 僅因外觀重複就抽取共用元件。
  - 例（不可提升）：擬移入的元件直接匯入特定頁面的 route、store、service 或型別 → SHALL NOT 移入 `src/components/`，先重構成不含頁面依賴的清楚介面或維持頁面專屬位置。
- **全域殼層例外**：全站 layout、導航列、頁尾或僅出現一次但服務整個應用程式的殼層元件，不以「使用次數」判定，SHALL 放在專案既有的 `src/layouts/` 或等價的全域殼層目錄。
  - 例：`DefaultLayout.vue` 提供多路由共用的 header/main/footer → 放 `src/layouts/DefaultLayout.vue`，SHALL NOT 因只有一個實例而放進某個 page 的 `components/`。
- **既有專案慣例優先**：新增或搬移元件前，SHALL 先讀目的專案的 `AGENTS.md`、`README.md` 與相鄰功能目錄；目的專案若已定義且不衝突的目錄慣例，SHALL 優先遵守。
  - 例：目的專案已用 `src/features/<feature>/components/` 作跨頁功能模組邊界 → 同功能域元件 SHOULD 留在該 feature 目錄，SHALL NOT 為符合本規則強制搬到 root `src/components/`。

## Vue SFC 區塊順序

新建的 Vue SFC SHALL 依 `<script setup>` → `<template>` → `<style scoped>` 順序書寫。

- 本次任務開始前已存在的 `.vue` 檔案不受此區塊順序規則約束；即使修改該檔案，也 SHALL NOT 僅為符合本規則而重排或重構。
- 本次任務新建的 `.vue` 檔案 SHALL 依此順序書寫。

- 未使用自訂樣式時 MAY 省略 `<style>` 區塊，SHALL NOT 為了湊順序新增空白 `<style>` 區塊。
- 需要影響全域樣式（全域 reset、第三方元件全域覆寫等元件作用域無法承擔的情境）時，MAY 使用未加 `scoped` 的 `<style>`，變更說明 SHALL 指出全域影響的必要原因。

## 既有元件的規則升級

- 若本次任務開始前已存在的 `.vue` 檔案不符合本 skill 的任一規則，SHALL 僅指出落差並詢問使用者是否要一併更新。
- 未取得明確同意時，SHALL NOT 僅為符合本 skill 而重構既有元件。
- 使用者已授權更新時，僅修改本次確認的規則落差；SHALL NOT 順帶進行未被要求的重構。

<!-- VUE-RULES-INSERTION-POINT -->

## 基本寫法

- Vue 元件 SHALL 使用 Vue 3 Composition API 與 `<script setup>`。
- TypeScript 依目標專案現況判定（原則見 `.agents/skills/designvault-constraints/SKILL.md` §1 目標專案優先原則）：
  - 目標專案有 `tsconfig.json`、`lang="ts"` 元件或 `.ts` 入口檔時，新檔案 SHALL 沿用專案既有的型別寫法與嚴格度（含 props／emits 型別宣告方式）。
  - JavaScript 專案 SHALL NOT 新增 `.ts`、`lang="ts"` 或以 TypeScript 為前提的驗收規則。
  - TS 與 JS 並存時，SHALL 以同一目錄或相鄰元件的寫法為準。
  - 修改既有檔案時 SHALL 維持該檔原本的語言；SHALL NOT 未經要求在 JS 與 TS 之間轉換。
- Props 與 emits SHALL 明確宣告；子元件 SHALL NOT 直接修改 props。
- 複雜 props、跨元件傳遞資料或 API 回傳資料 SHALL 明確說明必要欄位：TypeScript 專案 MAY 以型別宣告滿足，JavaScript 專案 MAY 以最小量 JSDoc、prop validator 或預設值滿足；SHALL NOT 強制為所有程式碼補型別註解。
- 元件 SHALL NOT 以不透明的大型物件取代資料契約；它需要的欄位必須在 props、型別宣告、JSDoc、validator 或預設值其中之一明確表達。

例：`UserSummary` 只需要 `id`、`name` 與 `avatarUrl` 時，SHOULD 以這些欄位作為介面，而非傳入未說明結構的完整 `user` 物件。

## 元件、composable 與 store 的責任邊界

- UI 元件 SHALL NOT 直接呼叫 API、讀取 router 或操作 store；這些責任由頁面、feature 容器或 composable 處理。
- Composable SHALL 以 `useXxx` 命名，並明確回傳資料、操作方法、`loading` 與 `error` 狀態。
- Store 僅用於跨頁、跨元件或需要長期保留的狀態；頁面局部狀態 SHALL 留在頁面或元件中。
- 純外觀相似、但資料模型、權限或流程不同的元件，SHALL NOT 因此抽成多個 boolean props 或模式旗標驅動的萬用元件；維持各自的頁面專屬元件。

例：會員列表與訂單列表皆有篩選面板，但篩選欄位與權限不同時，應各自維持頁面元件，而非建立包含 `isMemberMode`、`isOrderMode` 等旗標的共用元件。

## 非同步與互動狀態

- 使用遠端資料的畫面 SHALL 處理 initial、loading、empty、error、success 五種狀態。
- 送出、刪除或更新等操作 SHALL 顯示 pending 狀態並避免重複提交。
- 錯誤狀態 SHALL 提供可理解的訊息，以及重試或返回的合理途徑。
- 請求被新請求取代或元件已卸載時，SHALL NOT 以過期結果覆蓋目前畫面。

例：搜尋關鍵字連續變動時，較早請求後到達的結果不得取代較新關鍵字的結果。

## Template、reactivity 與資源清理

- 新建元件中的 `v-for` SHALL 為每一個項目提供唯一的 `:key`；SHALL NOT 直接以 `index` 作為唯一 key。
- `index` MAY 與項目的穩定業務識別值組合為 key，例如 `:key="item.id + '-' + index"`；`index` 本身不可作為唯一識別。
- 可從既有 reactive state 推導出的畫面資料 SHOULD 使用 `computed`；SHALL NOT 以 `watch` 複製成第二份 state。
- `watch` 僅用於外部副作用，例如重新查詢、同步 URL、儲存草稿或呼叫第三方 API。
- Template SHALL NOT 執行非同步呼叫、寫入 state 或其他副作用；重複使用或包含業務判斷的 expression SHOULD 移至 `computed`、method 或 composable。
- 元件或 composable 建立的 timer、全域 event listener、subscription、observer 或 object URL SHALL 在不再需要時清理；需要生命週期清理時，使用 `onUnmounted` 或等價機制。

## PrimeVue 與 Tailwind 的適用條件

處理 Vue 任務前，SHALL 依 `.agents/skills/designvault-constraints/SKILL.md` §1 目標專案優先原則，檢查目標專案的 `package.json`、入口設定與相鄰元件，確認是否已使用 PrimeVue 或 Tailwind；SHALL NOT 因本 skill 而安裝、導入或遷移任一工具。設計令牌是否套用 DesignVault 命名，依同檔 §2 的適用前提判定。

### 已使用 PrimeVue 的專案

- 複雜互動元件 SHOULD 優先使用既有 PrimeVue 元件。
- 涉及元件 API、props、slots、Pass Through 或 PrimeVue design token 時，SHALL 先載入 `primevue-lookup-primevue`，以官方文件為準。
- SHOULD 優先使用元件既有的 props、slots 與 Pass Through；SHALL NOT 以 `!important`、深層 selector 或大量 CSS 覆寫取代既有能力。
- Dialog、Menu、Popover 等元件的焦點與鍵盤互動 SHOULD 優先由 PrimeVue 處理。

### 已使用 Tailwind 的專案

- Tailwind 負責 layout、spacing 與頁面層級的視覺組裝。
- 色彩、字級、間距與圓角依 `designvault-constraints` §2（含引用前確認變數已定義）；本 skill 不重複定義 token 值。
- 新增 Tailwind arbitrary value 時，SHALL 載入 `tailwind-arbitrary-values`。

### 未使用 PrimeVue 或 Tailwind 的專案

- 專案未使用其中任一工具時，該工具相關規則不適用。
- 實作 SHALL 遵守目標專案既有的 UI 元件庫與 CSS 慣例；兩者皆未使用時，色彩等樣式值沿用目標專案既有變數，SHALL NOT 導入 DesignVault 令牌命名。

## 表單與無障礙

- 每個表單欄位 SHALL 有可見 label 或等價 accessible name。
- 驗證錯誤訊息 SHALL 與對應欄位關聯，並讓使用者理解修正方式。
- 圖示按鈕 SHALL 提供可理解的 accessible name。
- 關鍵資訊與操作 SHALL NOT 僅依賴 hover；所有互動必須可用鍵盤操作且焦點可見。
- 動態成功、失敗或驗證提示 SHOULD 以合適方式通知輔助技術，且 SHALL NOT 濫用 `aria-live`。
- 具體 WCAG 準則以既有無障礙 skill 為準，本 skill 不重複定義。

## 驗收

- 修改後 SHALL 執行目標專案已配置的 lint 與 build。
- 依變更風險執行既有測試：composable、資料轉換、權限或複雜互動 SHOULD 有單元測試；關鍵使用流程 SHOULD 有必要的端對端測試。
- 測試 SHALL 優先覆蓋錯誤處理、權限、資料邊界與關鍵操作；SHALL NOT 以固定 coverage 百分比作為品質目標。
- 新增或修改的程式碼 SHALL NOT 含未使用 imports、死碼、無意義的 `console` 輸出或未處理的 Promise。
