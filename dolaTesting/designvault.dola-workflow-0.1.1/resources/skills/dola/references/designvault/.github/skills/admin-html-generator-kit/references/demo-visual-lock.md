# Demo Visual Evidence Guide

本文件只說明公版截圖、SA 附圖與歷史 reference 的判讀方式，不定義任何色彩、尺寸、元件或版型規則。

所有正式設計與 runtime contract 統一以 `../design.md` 為準。若本文件與 `design.md` 衝突，一律以 `design.md` 為準。

## 證據來源

- 公版設計稿與歷史 provenance：用來理解規則形成原因、比對輸出偏差，不是執行期規格。
- SA 需求與附圖：用來取得內容、欄位、區塊順序、資料關係、操作流程與特殊狀態。
- `generated/base-template.html`：用來確認現行 HTML 結構、class 與互動骨架。
- `sa-test-results.md`：用來記錄模型反覆出現的輸出偏差。

## 截圖判讀

可以採用：

- 欄位名稱與資料內容。
- 區塊順序與資訊架構。
- 操作流程、資料關係與特殊狀態。
- 可重現的破版或互動缺陷。

不得直接採用：

- 截圖中的色彩、字級、間距、圓角、陰影或元件外觀。
- wireframe、Figma 或既有系統截圖中的另一套 shell。
- 臨時標註、框線、裁切結果或展示頁文案。
- 歷史 reference 的節點名稱、展示卡與說明文字。

## 偏差回補流程

1. 先把實際輸出偏差與證據記錄到 `../sa-test-results.md`。
2. 判斷問題是否可泛化；單一案例內容不得升級成公版規則。
3. 可泛化的設計或生成規則只回補 `../design.md`。
4. 執行 `npm run generate-admin-html-specs` 重新產生對外規格。
5. 執行 `npm run check-admin-html-specs` 確認沒有 generated drift。

禁止在本文件補寫按鈕、表格、sidebar、topbar、RWD 或 token 的具體樣式；這些內容應直接更新 `design.md`。