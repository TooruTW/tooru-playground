# Admin HTML Generator Kit

標案後台 HTML 的公版契約與 SA 一鍵使用包。`demo-html-generator` 與 SA 共用同一套 shell、token、元件、頁型與 QA 規則。

## 單一來源

自然語言形式的設計與生成規則只維護在 `design.md`。

```text
design.md
  -> generated/admin-html-generation-spec.md
  -> generated/sa-one-click-prompt.md
```

兩份 generated Markdown 由腳本產生，不得人工修改。`SKILL-DETAIL.md` 只記錄維護流程，`references/demo-visual-lock.md` 只記錄證據判讀方式，兩者都不維護樣式副本。

## SA 使用

1. 打開 `generated/sa-one-click-prompt.md`。
2. 在最下方「SA 畫面需求」貼上自然語言需求。
3. 將整份內容交給 AI。
4. 取得 `output/demo/YYYY-MM-DD/` 下可直接開啟的 HTML、CSS、JavaScript 與必要資源。

SA 不需執行 npm、理解 Vue/PrimeVue，或附上公版設計稿。需求附圖只提供內容、欄位、流程與資訊架構。

## 維護設計規則

```powershell
# 1. 只修改 design.md
npm run generate-admin-html-specs
npm run check-admin-html-specs
```

若 check 失敗，表示 generated Markdown 過期或被人工修改，重新執行 generate 即可。

## 其他程式來源

- token 數值：`sources/tokens.js`、`sources/typography.js`
- token CSS 產物：`generated/design-tokens.css`
- HTML 結構與 class：`generated/base-template.html`
- 模型偏差紀錄：`sa-test-results.md`
- 歷史來源對應：`references/source-map.md`

修改 token 時執行：

```powershell
node .github/skills/admin-html-generator-kit/scripts/extract-tokens.js
```

## 驗證

```powershell
npm run check-admin-html-specs
npm run validate
npm run validate-designvault
npm run check-workflow
```

完整檔案責任與異常處理見 `SKILL-DETAIL.md`；所有具體設計規則見 `design.md`。