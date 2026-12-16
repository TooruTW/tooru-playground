---
name: admin-html-generator-kit
---

# Admin HTML Generator Kit Detail

## 目標

本套件是標案後台與管理介面 demo 的唯一公版框架。它集中管理設計契約、token 來源、模板結構與 SA 使用的衍生規格，避免多份文件各自維護相同的樣式規則。

## 唯一規格來源

`design.md` 是唯一可人工維護的自然語言設計契約，包含視覺規則、元件行為、頁面組成、交付要求與 QA。

本文件不得新增、修改或覆蓋設計數值。色彩、尺寸、字級、間距、元件變體、shell 行為與禁止事項皆只能在 `design.md` 定義。

以下 Markdown 為衍生產物，禁止手動修改：

- `generated/admin-html-generation-spec.md`
- `generated/sa-one-click-prompt.md`

## 檔案職責

| 檔案或目錄 | 職責 |
| --- | --- |
| `design.md` | 設計、執行期、交付與 QA 契約。 |
| `sources/` | 可編輯的 token 與字體來源資料。 |
| `scripts/extract-tokens.js` | 將來源 token 轉為 `generated/design-tokens.css`。 |
| `generated/design-tokens.css` | demo 使用的衍生 CSS custom properties。 |
| `generated/base-template.html` | 公版 shell 結構、class 名稱與元件骨架；必須實作 `design.md`，不能成為另一份規格來源。 |
| `scripts/generate-specs.js` | 由 `design.md` 產生 SA 與 AI 使用的兩份 Markdown。 |
| `references/source-map.md` | 檔案所有權與歷史來源對照。 |
| `references/demo-visual-lock.md` | 視覺證據與偏移處理指引。 |
| `provenance/` | 僅供歷史追溯，不是執行期契約。 |

## 維護流程

### 修改設計規則

1. 修改 `design.md`。
2. 僅在模板結構或實作不再符合契約時，更新 `generated/base-template.html`。
3. 執行 `npm run generate-admin-html-specs`。
4. 執行 `npm run check-admin-html-specs`。
5. 依 `design.md` 的 QA checklist 驗證代表性 demo。

### 修改 token

1. 修改 `sources/` 內對應來源。
2. 執行 token 匯出腳本，更新 `generated/design-tokens.css`。
3. 只有語意角色或允許用法變更時，才同步修改 `design.md`。
4. 契約文字變動後，重新產生並檢查兩份 Markdown。

### 修改模板結構

1. `generated/base-template.html` 僅處理共用 HTML 結構、class 命名與 `design.md` 的直接實作。
2. 模板參考檔可保留其自身的內嵌 CSS 與 JavaScript；實際輸出的 demo 仍須遵循 `design.md` 的外部資產要求。
3. 不得新增第二套 shell、元件命名或獨立的視覺數值。

## Modal 規則來源與衝突處理

`page.modal` 的 overlay runtime contract 源自 OpenSpec change `standardize-admin-modal-contract`：三張後台 PNG（部門新增、角色編輯、部門編輯）作為候選規則來源，用來歸納可泛化的 modal 行為模式；PNG 本身不是執行期規格。

- PNG 只提供候選差異，是否吸收為公版規則以 `design.md` 的決策為準；PNG 的精確座標、遮罩濃度與文案視為非規格資料，不得直接覆蓋既有規則。
- 對照頁 `output/demo/2026-07-08/activity-registration-batch-review-modal.html` 是示意型 preview 頁，不作為 modal runtime contract 來源，此次規則回寫不修改該檔案。
- 衝突處理原則：PNG 與既有 shell、token、字級、icon 或 QA checklist 衝突時，一律優先保留既有規則；只有可泛化的行為模式才回補 `design.md`。
- 完整候選差異、衝突點與決策記錄於 `openspec/changes/standardize-admin-modal-contract/design.md`（Candidate Differences From PNG、Conflicts And Recommendations、Decisions）。

## 執行期使用

`demo-html-generator` 產生標案後台或管理介面 demo 時，必須使用本套件的公版 shell，並依 `design.md` 的交付結構組裝頁面內容。

## 驗證

契約異動後執行：

```powershell
npm run generate-admin-html-specs
npm run check-admin-html-specs
npm run validate
```

衍生 Markdown 的 drift 代表來源契約或輸出檔未同步。應先在 `design.md` 確認預期規則，再重新產生並檢查。
