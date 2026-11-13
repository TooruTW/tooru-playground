# 互動元件與 CSP 人工驗收清單

**Last Updated:** 2026-11-06

review 層 3 命中「連結、按鈕、選單、換頁、燈箱觸發」類元件時載入。修法見 [patterns.md §18](../../scan/references/patterns.md#18-連結與按鈕語意相容-csp)；自動檢查為 a11y-website-audit 驗收慣例 ZH-11。

## 驗收前準備

- [ ] 依本次 `a11y_scope` 驗收：只有前台時，以 [UNIFIED-ENTRY.md 1d](../../UNIFIED-ENTRY.md#1d-前台辨識a11y_scope-front) 的辨識結果為準（例如前台 `_Layout_forestage`、後台 `_Layout_backstage`）；搜尋結果要依版型與引用關係分開，不要把後台頁算進前台
- [ ] 確認網站的 CSP 設定（`script-src` 是否只允許 nonce）；若有 CSP，下列行內寫法在瀏覽器上一定失效
- [ ] 以實際啟動的站台測試（非靜態 HTML），開 DevTools Console

## 原始碼檢查

- [ ] 前台 View 與前台 JS（含字串模板）搜尋 `javascript:`、`onclick=`、`onchange=` 等行內事件，結果為零
- [ ] 搜尋時排除後台版型的頁面，以及只被後台頁引用的 JS；被註解掉的舊程式碼直接刪除，不要留在檔案裡讓搜尋結果不為零
- [ ] 會換頁的元件是 `<a href="實際網址">`，沒有 `role="button"`、`data-link`
- [ ] 頁內動作的元件是 `<button type="button">`
- [ ] 資料沒有網址時輸出純文字，不輸出空連結

## 瀏覽器操作

- [ ] Console 沒有 CSP 違規訊息（`Refused to execute inline event handler`、`Refused to run the JavaScript URL`）
  - 開發環境專屬的訊息（如 Visual Studio `_vs/browserLink`、`aspnetcore-browser-refresh.js`）可忽略
  - 外部樣式表、字型被 `connect-src`／`style-src` 擋下屬 CSP 設定問題，另行回報，不算本清單未通過
- [ ] 主選單等導頁連結：一般點擊、鍵盤 Enter 正確導頁；中鍵、Ctrl＋點擊、Shift＋點擊、⌘＋點擊（macOS）都在新分頁開啟正確頁面，原分頁不動
- [ ] 只用鍵盤 Tab／Shift＋Tab 可聚焦全部互動元件，Enter 可操作；按鈕另測 Space
- [ ] 下拉開關：是 `<button>`、名稱說明用途、Enter／Space 展開收合，`aria-expanded` 隨之切換
- [ ] 每個可聚焦元件都有實際作用；暫無作用者已移除，或 `disabled` 並註明原因
- [ ] 換頁：第一頁「上一頁」停用、最後一頁「下一頁」停用、只有一頁時兩顆都停用
- [ ] 另開新視窗的連結有「另開新視窗」提示，且帶 `rel="noopener noreferrer"`

## 掃描補充

- [ ] axe 掃描受影響頁面：`button-name`、`link-name`、`aria-allowed-role`、`nested-interactive` 為 0
- [ ] 以 div 模擬的表格無 `aria-required-children`／`aria-required-parent`（見 [patterns.md §8](../../scan/references/patterns.md#8-資料表格)）
- [ ] 頁籤無 `listitem`／`aria-required-parent`（見 [aria-patterns.md 問題 3](../strategies/aria-patterns.md)）

## 回報

- 自動化工具只能證明結構正確；螢幕閱讀器（NVDA）實際朗讀若未測，要在報告中註明「未以螢幕閱讀器實測」
- 範圍外發現另列一節，不混入本次驗收結論
