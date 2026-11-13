# Admin HTML Kit Ownership Map

本文件只記錄來源與產物責任，不定義設計樣式。所有自然語言設計規則以 `../design.md` 為準。

## 可編輯來源

| 檔案 | 唯一責任 |
| --- | --- |
| `design.md` | foundation、delivery、shell、元件、頁型、a11y、禁止事項與 QA 契約 |
| `sources/tokens.js` | 色彩、圓角、focus、shadow 等 token 數值 |
| `sources/typography.js` | 字體、字級與行高數值 |
| `generated/base-template.html` | HTML 結構、class 與互動骨架 |
| `sa-test-results.md` | 真實模型輸出偏差與回補依據 |

## 可重建產物

| 檔案 | 產生來源 | 命令 |
| --- | --- | --- |
| `generated/design-tokens.css` | token sources | `node .github/skills/admin-html-generator-kit/scripts/extract-tokens.js` |
| `generated/admin-html-generation-spec.md` | `design.md` | `npm run generate-admin-html-specs` |
| `generated/sa-one-click-prompt.md` | `design.md` + 固定 SA 指令 | `npm run generate-admin-html-specs` |

generated Markdown 禁止人工修改；使用 `npm run check-admin-html-specs` 檢查 drift。

## 維護文件

| 檔案 | 用途 |
| --- | --- |
| `SKILL.md` | skill 入口與最短工作流 |
| `SKILL-DETAIL.md` | 檔案責任、生成與驗證流程 |
| `README.md` | SA 與維護者使用說明 |
| `references/demo-visual-lock.md` | 截圖、reference 與偏差證據的判讀方式 |
| `sources-audit.md` | 初始來源盤點與採用決策 |

維護文件不得重述 `design.md` 的具體 token、尺寸或元件樣式。

## 歷史 Provenance

以下資料只供追溯，不是 runtime source：

- `.github/provenance/admin-html/component-list-SA/`
- `.github/provenance/admin-html/demo-html-admin-reference/`

歷史來源可用來解釋設計決策或確認舊偏差，但不得直接覆蓋現行 `design.md`、token source 或 base template。