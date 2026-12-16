# demo-html-generator 工作流程細節

## 任務定位

- `htmlMode = demo-html`
- 輸出不需 build 的靜態 demo；後台管理型 demo 預設採日期目錄與外部資產，非後台類 demo 依需求決定是否自包含
- 後台管理型 demo 需先讀 `.github/skills/admin-html-generator-kit/SKILL.md` 與其 runtime contract，並統一沿用同一套標準框架
- 截圖模式預設 viewport 為 `1440x900`
- 目標讀者為業主、PM、評審委員

## Payload 欄位

關鍵欄位：`task`、`target`、`mode`、`requirement`、`pageType`、`sections`、`components`、`dataFields`、`referenceTemplate`、`sourceUrl`、`capturePath`、`viewport`、`pages`、`outputPath`、`context`。

- `target` 是頁面、元件或來源的語意目標，不得把它推定為輸出路徑。
- `outputPath` 是選填的明確輸出覆寫；預設值與行為以 `dola/ROUTING-CONTRACT.md`「輸出路徑（outputPath）」一節為準，本檔不重複定義。
- 若使用者明確提供合法 `outputPath`，可以覆寫預設目錄；不得由 agent 自行把 `target` 轉成任意輸出路徑。

## 技術規格

- 後台管理型 demo：預設輸出 HTML、`assets/css/style.css`、`assets/js/main.js`，結構與樣式以 `admin-html-generator-kit` 為準
- 只有使用者明確要求「單一、完全獨立且可攜式的 HTML Demo」時，後台管理型 demo 才可把 CSS 與 JavaScript 內嵌在同一份 HTML
- 後台管理型 demo 若需要 icon，統一使用 Lucide CDN
- 非後台類 demo 才可視情境使用 Tailwind CSS Play CDN 與 Alpine.js CDN
- 非後台類 demo 若需要 icon，可使用 Lucide CDN 或 inline SVG
- 色彩用 CSS 變數或既定 token，不寫死任意 HEX；後台管理型 demo 必須優先沿用 kit 轉譯後 token
- 公版字型或 icon 等第三方資源可走 CDN；本次頁面 CSS 與功能型 JavaScript 預設使用本地相對路徑

## 輸出原則

1. 後台管理型 demo 預設不是自包含檔案，必須使用日期目錄與分離資產；明確要求單一可攜式 demo 時才例外
2. 使用意義明確的 placeholder 資料
3. 視覺完整性優先
4. 後台管理型 demo 需抽取 `admin-html-generator-kit` 的標準框架與 admin contract
5. 不得以 hero banner 或單頁卷軸敘事作為後台主版型
6. `draft` 只輸出骨架與區塊說明
7. `page` 輸出完整單頁 HTML
8. `batch` 先抽共用 shell，再展開差異頁

## 執行流程

1. 正規化需求
2. 後台情境先抽取 admin contract，並鎖定 `admin-html-generator-kit` 為唯一標準框架來源
3. 設定最小必要 CDN
4. 產出 HTML 與分離的 CSS、JavaScript
5. 寫檔位置依 `dola/ROUTING-CONTRACT.md`「輸出路徑（outputPath）」一節：只有使用者明確提供的合法 `outputPath` 可以覆寫
6. 執行交付 QA gate
7. 回呼 dola

## 後台 demo 交付 QA gate

交付前必須實際檢查以下項目，任一項未通過時只能回報 `needs-revision`，不得回報 `pass`：

1. 產物實際落點符合 `dola/ROUTING-CONTRACT.md`「輸出路徑（outputPath）」一節：使用者提供 `outputPath` 時落在該路徑，未提供時落在唯一預設值。
2. HTML、CSS、JavaScript 已分離，且 HTML 以相對路徑引用存在的資產檔。
3. HTML 不含 `<style>`。
4. HTML 不含功能型內嵌 `<script>`；第三方外部 `script[src]` 不在此限。
5. HTML 不含 `style` 屬性。
6. HTML 不含 `onclick`、`onchange`、`oninput`、`onsubmit` 等行內事件屬性。
7. 已依 `admin-html-generator-kit` 檢查設計 token、頁型結構、未授權顏色／圓角／陰影與禁止的 hero 版型。

若使用者明確要求單一可攜式 demo，僅第 2 至 4 項可依該要求豁免；仍須在 callback 中註明豁免依據，其餘項目不得省略。

## 截圖模式

1. 取得 `sourceUrl`
2. 取得 `capturePath`
3. 取得裝置類型 A/B/C
4. 套用 viewport 預設
5. 必要時建立尺寸子資料夾
6. 載入內容並截圖
7. 輸出 PNG
8. 回呼 dola

## 必要詢問

僅在不確定 demo 主題、業務情境、來源網址、輸出位置或裝置類型時詢問。
