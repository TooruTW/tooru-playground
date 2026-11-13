---
name: admin-html-generator-kit
description: 統整並合併標案後台公版樣式、元件與設計系統規則，產出 SA 可複製貼給 AI 的單檔 HTML 生成規格，並作為 demo-html-generator 在標案後台情境下的唯一標準框架入口。使用時機：需要維護後台 HTML 生成規格、SA 輸入模板、內建設計 token、元件 catalog、頁型範本，或驗證 AI 產出的後台 HTML 是否符合公版。
license: MIT
caller: demo-html-generator
metadata:
  author: DesignVault
  version: "0.1"
---

# admin-html-generator-kit

## 何時用

- 要把標案後台的公版樣式、元件、頁型與 AI 生成規則收斂成單一 SA 可用規格。
- 要提供 `demo-html-generator` 在 admin/backoffice 情境下使用的 canonical runtime contract 與標準框架入口。
- 要維護已合併進本 skill 的公版 token、shell、元件規則與 HTML 護欄。
- 要維護 `.github/skills/admin-html-generator-kit/design.md`，並由它重新產生 SA 與 AI 規格。

## 快速判斷

- 執行期只認本 skill 的 generated artifacts 與內建 sources。
- `design.md` 是唯一人工維護的設計與生成契約；視覺、元件、頁型、輸出與 QA 規則異動只更新此檔。
- `generated/admin-html-generation-spec.md` 與 `generated/sa-one-click-prompt.md` 是衍生產物，不得人工修改；SA 最終只拿一份 Markdown 規格檔，不拿 Vue 專案或多檔資料夾。
- 維護者可用腳本同步 token，但 SA 不執行腳本；`demo-html-generator` 若要產出後台管理型 demo，應以本 skill 作為唯一 canonical 知識入口。
- 所有後台 HTML 生成規格必須低自由度、可檢核，預設以 `output/demo/YYYY-MM-DD/` 專案結構輸出（HTML / CSS / JavaScript 分離管理），除非使用者明確要求單一可攜式 HTML Demo，否則不得內嵌完整 CSS 與 JavaScript。
- 不得把後台頁面做成 landing page / hero layout，也不得另創第二套 sidebar、topbar、button、table 或 pagination 樣式。

## 輸入契約

- `design.md` 異動（token / 元件 / 頁型 / QA 規則）或 SA 要求新頁型時，觸發規格重新生成。

## 輸出契約

- `generated/admin-html-generation-spec.md`、`generated/sa-one-click-prompt.md`：SA 僅取用單一 Markdown 規格檔，不拿 Vue 專案或多檔資料夾。
- 必須通過 `npm run check-admin-html-specs` 確認無 drift 才可交付。

## 驗收條件

- 0/1：generated 規格與 `design.md` 無 drift（`check-admin-html-specs` 通過）
- 0/1：SA 規格未暴露 `node_modules`、`dist`、Vue SFC 或 PrimeVue API
- 0/1：`demo-html-generator` 交付前已跑完 QA Checklist，並依 `tender-html-consistency-gate` 回報 status/artifact/next-hint

## 工作流程

讀取來源 → 異動先走 OpenSpec change `admin-html-generator-kit-foundation` → 提供 runtime contract → `npm run generate-admin-html-specs` + `check-admin-html-specs` → QA checklist 驗證。完整步驟見 `SKILL-DETAIL.md`「維護流程」。

## 詳細說明

完整來源策略、檔案責任、runtime contract、SA 規格與 OPSX 階段見 `SKILL-DETAIL.md`。
