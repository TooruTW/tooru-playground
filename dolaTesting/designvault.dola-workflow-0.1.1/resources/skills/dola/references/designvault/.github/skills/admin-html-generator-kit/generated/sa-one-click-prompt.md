<!-- AUTO-GENERATED from ../design.md by scripts/generate-specs.js. DO NOT EDIT. -->

# SA 一鍵複製給 AI

請依照下方完整契約與「SA 畫面需求」，建立可直接下載與開啟的後台 HTML 專案。

## 固定指令

1. 請建立 `output/demo/YYYY-MM-DD/` 專案結構，提供完整檔案下載或逐檔完整內容。
2. HTML、CSS、JavaScript 必須分離，HTML 使用相對路徑引用資產，不需安裝套件或執行 build。
3. 請自行從自然語言判斷 pageType，並完整套用下方契約；不得另創後台殼層或視覺系統。
4. 若附有截圖，只讀取內容、欄位、流程與資訊架構，不得沿用截圖樣式。
5. 若模型不支援檔案產出，請明確說明，並逐檔輸出 HTML、CSS、JavaScript 與必要資源的完整內容。

---

<!-- AUTO-GENERATED from ../design.md by scripts/generate-specs.js. DO NOT EDIT. -->

# 後台 HTML 畫面生成規格

本檔是給 AI 與進階使用者的完整規格，由 `design.md` 自動產生。規則異動請只修改 `design.md`，再執行 `npm run generate-admin-html-specs`。

---

# 後台公版 — Style Reference

> structured operations on a green foundation

**Theme:** light admin

標案後台公版以高資訊密度、清楚操作層級與可重複組裝為核心。淺灰背景承載白色內容卡，深綠 topbar 建立系統層級，主綠用於主要操作，橘色用於已定義的輔色按鈕、分類與強調情境。介面服務日常查詢、維護、審核與資料處理，而不是行銷、品牌敘事或展示型 dashboard。

**狀態**：現行設計契約
**最後更新**：2026-07-31

本文件是 `admin-html-generator-kit` 的唯一設計契約。SA 與 `demo-html-generator` 必須將需求內容組入既有公版，不得重新設計第二套後台。

## 使用範圍與權威順序

適用於所有標案型 admin、backoffice、管理介面與後台 demo。既有系統延伸應先遵循該系統的既有頁框，不直接套用本文件。

規則衝突時，依下列順序決定：

1. 本文件的明確設計與 runtime contract。
2. `sources/tokens.js` 與 `sources/typography.js` 的 token 值。
3. `generated/base-template.html` 的 HTML 結構與 class 命名。
4. SA 需求與附圖中的內容、欄位、流程及資訊架構。

SA 附圖不得覆蓋本文件定義的色彩、字級、間距、圓角、陰影、元件或 shell。歷史 provenance 僅供追溯，不是執行期規格來源。

`generated/admin-html-generation-spec.md` 與 `generated/sa-one-click-prompt.md` 是本文件的衍生產物，不是新的權威來源，禁止人工修改。規則異動後執行 `npm run generate-admin-html-specs` 重新產生，再以 `npm run check-admin-html-specs` 檢查同步狀態。

## Delivery Contract

- 預設輸出至 `output/demo/YYYY-MM-DD/`。
- HTML 位於日期資料夾根目錄，使用相對路徑引用 `assets/css/style.css` 與 `assets/js/main.js`。
- CSS 與 JavaScript 須外部化；僅在使用者明確要求完全獨立、可攜式單檔 demo 時，才允許內嵌例外。
- HTML 不得使用 `<style>`、功能型內嵌 `<script>`、`style` 屬性或行內事件。
- JavaScript 不得寫入 inline style；視覺狀態一律以 CSS class 切換。
- 不使用 Vue、React、PrimeVue、Tailwind CDN、Bootstrap 或建置步驟。
- 正式 icon 一律使用 Lucide；不得使用 emoji、文字圖示、Font Awesome、Bootstrap Icons、Material Icons 或未定義的手刻 SVG。

## Tokens — Colors

### Color Roles

所有顏色必須以 CSS custom property 表達，並從 `generated/design-tokens.css` 的色彩系統轉譯。不得在元件 CSS 寫入新的 HEX、RGB、HSL 值。

| Name | Value | Token | Role |
| --- | --- | --- | --- |
| Page | `#E9ECEF` | `--bg-page` | 頁面背景與大面積底層。 |
| Paper | `#FFFFFF` | `--bg-surface` | card、input、dialog 與 action bar。 |
| Subtle | `#F8F9FA` | `--bg-subtle` / `--gray-100` | hover、斑馬列、次要面板。 |
| Ink | `#343A40` | `--text-main` | 一般文字與 icon。 |
| Ink muted | `#6C757D` | `--text-muted` | 輔助資訊與次要文字。 |
| Border | `#DEE2E6` | `--border` | card、欄位與表格邊界。 |
| Primary | `#167E66` | `--primary-500` | 主按鈕、主要 icon 操作。 |
| Primary hover | `#116854` | `--primary-600` / `--primary-hover` | 主按鈕 hover。 |
| Secondary | `#F0881F` | `--secondary-500` | 輔色按鈕與已定義的分類強調。 |
| Secondary hover | `#E16E15` | `--secondary-600` | 輔色按鈕 hover。 |
| Success | `#1A844A` | `--success` | 成功狀態與成功操作。 |
| Danger | `#E21D12` | `--danger` | 刪除與破壞性操作。 |
| Pending | `#FF8610` | `--pending-500` | 待處理與警示狀態。 |

目前 canonical 主題是綠色 primary 與橘色 secondary。不得回退為舊藍色主題，或加入另一組品牌主色。

## Tokens — Typography

### Noto Sans TC — All Interface Text

主要中文字體為 `"Noto Sans TC", ui-sans-serif, system-ui, sans-serif`。後台以字重、顏色與間距建立資訊層級，不以放大標題或裝飾性字體建立視覺焦點。

| Role | Size | Line Height | Weight | Token |
| --- | --- | --- | --- | --- |
| secondary | 14px | 1.5 | 400-600 | `--text-sm` |
| body | 16px | 1.5 | 400 | `--text-base` |
| label / table header | 16px | 1.5 | 700-800 | `--text-base` |
| section title | 16px | 1.25 | 800-900 | `--text-base` |

生成後台時只使用 14px 與 16px。`sources/typography.js` 中較大的舊有 scale 是來源快照，不得直接用於本 kit 的 HTML 輸出。不得使用負 letter-spacing 或以大字級製造 landing page 層級。

## Tokens — Spacing & Shapes

**Base unit:** 4px
**Density:** operational and compact

### Spacing Scale

| Name | Value | Typical Use |
| --- | --- | --- |
| 4 | 4px | icon/text gap、緊湊元件。 |
| 8 | 8px | control gap、small button padding。 |
| 12 | 12px | table wrap margin、欄位內距。 |
| 16 | 16px | 區塊間距、內容區桌機邊距。 |
| 24 | 24px | 較大 card 內距。 |
| 32 | 32px | 大型區塊留白。 |
| 48 | 48px | 空狀態與大面積區隔。 |

### Border Radius & Shadows

| Element | Value | Role |
| --- | --- | --- |
| controls | 4px | button、input、select、textarea。 |
| cards / category tabs | 8px | 查詢卡與一般容器。 |
| dialog | 12px | modal container。 |
| badge / current page | 999px | 狀態 badge 與當前頁碼。 |
| card shadow | `--shadow-1` | `0 4px 17px rgba(156, 161, 186, 0.25)`。 |

所有元件的尺寸、gap、padding、margin、height 與 radius 都使用 4px 的倍數。唯一例外是 1px border、999px pill，以及依本契約明確指定的 button padding：`medium` 的 8px 10px、`small` 的 6px 8px。

不得使用厚重陰影、玻璃擬態、漸層或未定義圓角。

## Surfaces & Elevation

| Level | Name | Token | Purpose |
| --- | --- | --- | --- |
| 0 | Page | `--bg-page` | 最外層的淺灰藍畫布。 |
| 1 | Topbar | `--primary-500` | 固定全域導覽與綠色背景延伸。 |
| 2 | Card | `--bg-surface` | 查詢、列表、表單與資訊容器。 |
| 3 | Subtle | `--bg-subtle` | hover、斑馬列與次要區塊。 |

- Card 使用 1px 淺色 border 與 `--shadow-1` 的淡陰影；視覺上略高於 page，不能像行銷卡片般浮誇。
- Filled button 依色彩對比建立層級，不額外加厚重陰影。
- Focus 以 2px 公版 focus ring 與 2px offset 表示，不用位移或動畫代替。

## Admin Shell

### 4.1 Shell

- `.app-layout` 必須包含 `.sidebar`、`.app-main`、`.topbar` 與 `.page`。
- `.sidebar` 預設寬度為 64px，白底、右側 1px 淺色邊框，只顯示 icon。
- 可提供展開狀態，但 280px 展開 sidebar 只能是次要互動狀態，不得作為預設畫面。
- `.topbar` 高度固定 80px，使用 `--primary-500` 綠底，在內容捲動時 sticky；其層級高於一般內容與 table sticky header，低於 modal overlay 與 dialog，且不得設定 `border-bottom`。
- topbar 固定包含：24px「此頁標題」、14px 麵包屑、字體大小選單（大／中／小，預設中）、使用者名稱、前台按鈕、登出按鈕。字體大小的三個選項皆為 16px，並各自為 32px 圓形點擊區；預設「中」以白色圓形背景標示選中。所有內容在同一條水平列排列；`.topbar__start` 靠左並包含 title 與 breadcrumb，兩者固定間距 20px；`.topbar__meta` 靠右。
- 首頁使用 Lucide `home` icon，不得用「首頁」文字取代；首頁 icon 的外層 `span` 使用 `inline-flex` 與 `align-items: center`，避免 icon 依 inline baseline 上移。
- `topbar__title` 是唯一允許的 24px 粗體文字例外；`.topbar__meta` 文字固定為 16px、`font-weight: 400`，其餘 topbar 輔助文字維持 14px、`font-weight: 400`，不得自行加粗。
- topbar 下方綠色背景延伸 248px，讓第一張主要 card 疊於背景下緣。
- `.page` 不得設定 `max-width`；其寬度由 shell 與 viewport 自然撐滿，固定使用 `padding: 0 16px 48px`，主要區塊間距為 16px。

### 4.2 Sidebar navigation

- `.sidebar__nav` 不得使用 `overflow: auto` 或 `overflow: scroll`，採 `overflow: visible`。
- 一般項目為深色文字；hover 使用 `--gray-200` 背景；active 才可使用淡綠底與深綠字。
- 不得將 sidebar 改為整片深綠底白字，也不得將展開文字欄當作預設。

### 4.3 Basic RWD

- 桌機以 1440px 為基準；手機以 375px 為基準，並在 `@media (max-width: 768px)` 套用以下規則。
- mobile shell 使用固定 topbar、左側 drawer 與遮罩；sidebar 預設以 `transform: translateX(-100%)` 隱藏，漢堡按鈕開啟時從左側滑入。drawer 寬度為 `min(280px, calc(100vw - 48px))`，保留系統名稱與 icon + 文字導覽項目；點擊遮罩、drawer 關閉按鈕或 Escape 必須關閉。
- mobile topbar 的左側是漢堡按鈕、右側是 user icon；`.topbar__start` 保持水平排列，頁面標題靠左、breadcrumb 靠右，並使用 `margin: 8px 0`。user icon 展開選單時，只包含字體大小、前台與登出，不顯示使用者名稱或分隔符號；點擊外部或 Escape 必須關閉。桌機仍維持 80px 單列 topbar 與既有字級契約。
- `.filter-grid`、`.info-grid` 與 `.stat-grid` 改為單欄；filter actions 靠左且可換行。category tabs 可水平捲動，不得壓縮文字或截斷主要內容。
- data table 保留 `.table-wrap` 的水平捲動，table 最小寬度不得低於 720px；可依需求改用 `component.mobileCardList`，但不可同時隱藏所有資料欄位。pagination 與 action bar 均可換行，action bar 在 mobile 固定使用 `left: 0`。

## 4.4 Fixed action bar

- detail、form、edit 與權限設定等全頁主要提交流程，必須使用 `class="action-bar"`。
- action bar 固定於 viewport 底部，白底、上方淡線、淡陰影，按鈕群組置中；不是 modal footer。
- 必須使用 `left: var(--current-sidebar-width); right: 0; bottom: 0;`。
- sidebar 收合時，`--current-sidebar-width` 等於 64px；展開時，等於 `--sidebar-expanded-width`。sidebar toggle 必須同步 layout class 或 CSS custom property。
- `.page` 必須留出足夠底部 padding，避免內容被 action bar 覆蓋。
- 不得使用 `sticky-actions`、`page--form`、`page--detail` 或其他自訂 shell modifier 取代既有 class。

## Components

### Button System

同一操作列只能使用一個主要操作。primary、secondary、gray 是一般操作的三種主要實體樣式；必要時可使用 outline 作為低強度輔助操作，或使用語意 variant，例如破壞性刪除使用 danger。不得新增 neutral、pill 或未定義 variant。

| Size | Padding | Typography | Radius | 適用情境 |
| --- | --- | --- | --- | --- | --- |
| `small` | 6px 8px | 14px | 4px | max-height 32px；所有列表與表格操作。 |
| `medium` | 8px 10px | 16px | 4px | max-height 36px；查詢卡、一般表單、modal footer、action bar。 |

| Variant | Role | Treatment |
| --- | --- | --- |
| primary | 完成、儲存、查詢、提交 | `--primary-500` 底、白字；hover 使用 `--primary-600`。 |
| secondary | 輔色操作 | `--secondary-500` 底、白字；hover 使用 `--secondary-600`。 |
| gray | 列出全部、取消、返回 | `--gray-600` 底、白字；hover 使用 `--gray-700`。 |
| outline | 低強度輔助操作 | 透明底、`--primary-500` 邊框與文字；hover 使用 `--primary-100`。 |
| danger | 刪除與其他不可逆操作 | `--danger` 底、白字；hover 使用 `--danger-hover`；執行前需確認。 |

- `.button` 不設定固定高度或 `min-height`；medium 設定 `max-height: 36px`，small 設定 `max-height: 32px`，按鈕高度由 padding 與字級自然決定且不得超過上限。
- `small` 是列表、toolbar 與表格操作的唯一尺寸；`medium` 用於查詢卡、一般表單、modal footer 與 action bar，不得自行建立 `large` 或其他尺寸。
- icon-only button 不構成第三種尺寸，必須繼承 small 或 medium 的 padding、max-height 與 4px radius，並提供清楚的 `aria-label`。
- button 字重固定為 `font-weight: 400`。有 icon 時，medium 的 icon/text gap 固定 8px，small 固定 4px；icon 僅作輔助，不得以 emoji 或文字符號取代。
- 主要操作採主綠底白字；secondary 採輔橘底白字；gray 採 `--gray-600` 底白字；outline 僅作低強度輔助操作；danger 採危險色底白字。所有 variant 必須提供對應 hover 色。
- 必須提供 default、hover、focus-visible、disabled 狀態。focus 使用公版 2px focus ring 與 2px offset；disabled 降低視覺強度且禁止操作。
- 列表的維護、歷程、檢視、編輯操作只能使用同色 icon 型或一致的文字按鈕型；不得混用裸文字 link、多組色彩或不同圓角。

### Form Controls

- input、select、date、textarea、checkbox、radio 的 label 為 16px，控制項圓角為 4px。
- input、select 與 select-like control 高度為 40px；一般 button 依 medium/small 尺寸上限，不設定 40px 高度。
- 篩選欄的 input/select/control 邊框固定使用 `--gray-500`。
- 控制項內距使用 `0 12px`；textarea 使用 `10px 12px`，最小高度 104px。
- select 必須使用一套 icon：採原生圖示時不再疊加 Lucide；採自訂箭頭時必須移除或遮蔽原生箭頭。
- focus 時使用公版 focus ring；error state 必須有文字說明，不得只依賴紅色邊框。
- required、readonly、disabled 狀態必須可辨識且不得改變既有欄位高度。

### Cards, Tabs, Toolbar & Tables

- Card 使用白底、1px 淺色 border、公版淡陰影與相應 radius；不得形成行銷式卡片牆。
- 列表頁第一區是 filter card，或 `category tabs + filter card`；頁名已在 breadcrumb 時，不得額外插入 page header card。
- 只要頁面具有篩選欄位，filter card 底部固定提供 primary「查詢」與 gray「列出全部」按鈕；按鈕依閱讀順序排列，查詢在前，且整組按鈕靠右。
- `category-tab` 高 48px、上方圓角 8px；未選中使用 `--primary-600` 白字，hover 使用 `--primary-700`；active 使用 `--secondary-500` 白字且不額外設定 hover 樣式。`.tab` 與 `.tab-panel.is-active` 不得設定 `min-width`，由內容與可用空間自然伸縮。
- 列表一律使用統一的 table 與 pagination 組合；列表 card 不顯示列表名稱或獨立標題。toolbar 與 table action 均靠左排列，所有列表與 table 按鈕一律使用 `small` 尺寸；除非需求明確要求，不得加入「已選取 N 筆」、提示、操作說明或其他佔位輔助文案。
- `.table-wrap` 必須使用 `margin: 12px`，四邊一致。
- data table 使用淡灰綠表頭，表頭高 40px、資料列高 48px、cell padding 12px、外框圓角 8px。
- 偶數資料列使用 `--gray-100`，row hover 使用 `--gray-200`；checkbox 為 16px 方框。
- pagination 置中並使用 `font-weight: 400`；page button 與 page-size control 為 32px 高，page size、總筆數、頁碼與跳頁控制不得因 `width: 100%` 而拆成多行。

### Fixed Component Ownership

| 元件 | 固定樣式與 class | 調整位置 |
| --- | --- | --- |
| Topbar | `.topbar`、`.topbar__title`、`.breadcrumb`、`.font-size-pill`、`.topbar__meta` | `generated/base-template.html`；規則同步至 generated Markdown。 |
| Button | `.button`、`.button--small`、`.button--primary`、`.button--secondary`、`.button--gray`、`.button--outline`、`.button--danger` | `generated/base-template.html`；色彩與 radius 在 `sources/tokens.js`。 |
| Form control | `.control`、`.select-like`、`.field` | `generated/base-template.html`；色彩與 radius 在 `sources/tokens.js`。 |
| Table | `.table-wrap`、`table`、`th`、`td`、`.table-action-*` | `generated/base-template.html`；組裝與 QA 在 generated Markdown。 |
| Pagination | `.pagination`、`.pager`、`.pager .is-current` | `generated/base-template.html`；組裝與 QA 在 generated Markdown。 |
| Tabs / status / modal | `.category-tab`、`.tab`、`.status`、`.modal-overlay`（`component.modalOverlay`）、`.modal-container`（`component.modalContainer`）、`.modal-header`（`component.modalHeader`）、`.modal-body`（`component.modalBody`）、`.modal-footer`（`component.modalFooter`） | `generated/base-template.html`；視覺限制以本文件為準，不得新增第二套 modal component 命名。 |
| Token values | color、radius、focus、shadow | `sources/tokens.js`，執行 `scripts/extract-tokens.js` 更新 `generated/design-tokens.css`。 |

### Status, Empty State & Modal

- Badge 字級 14px、半粗；成功為淺綠底，警示為淡黃底，中性為灰底；badge 可採完整膠囊圓角。
- Empty state 必須位於 card 中，使用 dashed 或 ghost panel；不得使用大型插畫式空狀態。
- `page.modal` 必須輸出覆蓋既有 admin shell 的真實 overlay runtime；系統不得以右側 preview panel、頁面卡片、靜態示意卡、`window.alert()` 或瀏覽器 confirm 取代 `component.modalOverlay` 的行為。
- `component.modalOverlay` 覆蓋整個 viewport 並壓暗既有 shell，使用灰黑透明遮罩，現行值為 `rgba(31, 41, 51, 0.44)`，可接受區間為 40% 到 48% 透明度；不得照抄單張設計稿的精確遮罩數值。
- `component.modalContainer` 置中顯示，白底、圓角維持既有 12px 與公版 dialog 陰影；modal 必須使用 `role="dialog"`、`aria-modal="true"` 與對應標題的 `aria-labelledby`。
- `component.modalHeader` 左側顯示標題，右側為關閉操作；標題字級維持 16px（不得放大至 18px 或 20px），以 `font-weight: 800` 或 `900` 加 `--color-teal-700` 表示層級；關閉操作固定使用 Lucide `x` icon button，`aria-label` 固定為「關閉」，不得使用純文字「關閉」、emoji 或手刻 SVG；header 下方保留 1px 分隔線。
- `component.modalBody` 使用垂直排列表單欄位，label 在 control 上方，控制項沿用既有 `.control` / `.select-like` 的 40px 高度、4px 圓角與既有間距規則；必填欄位以紅色星號標示，欄位錯誤以紅色文字貼近對應欄位呈現，不得只依賴紅色邊框表示錯誤。
- `component.modalFooter` 靠右對齊，取消在前、主要儲存或確認動作在後，兩者皆沿用既有 button variant 與 medium 尺寸，不得新增第二套 button 樣式；主要動作 SHOULD 使用語意相符的 Lucide icon（例如 `save`、`check`、`trash-2`）。
- 確認危險操作的 modal 使用明確警示 icon 與操作文案；不得使用 `window.alert()` 或瀏覽器 confirm。

## Page Patterns

| Page type | 必備區塊 | 組裝限制 |
| --- | --- | --- |
| `page.list` | filter panel、action toolbar、data table、pagination | 可加入 category/status tabs；不得有獨立 page header card。 |
| `page.detail` | page header、info card、status badge、section header、action bar | `.page` 保持原 class，不加 modifier。 |
| `page.form` | page header、form panel、form grid、form control、action bar | 全頁儲存操作只放 action bar。 |
| `page.modal` | overlay、container、header、body、footer | overlay 必須覆蓋整個 viewport 並壓暗既有 shell；不得以 preview panel、頁面卡片或 `window.alert()` 取代 modal runtime；footer 不適用 fixed action bar 規則。 |
| `page.dashboard` | page header、stat card grid、chart panel | 僅依需求加入待辦、提醒、報表區。 |

列表頁在 1440px 寬度下，查詢卡從 x=80 附近開始、寬度約 1350px；卡高必須由 filter 內容自然撐開，不得為了版面設定固定高度或加入多餘空白。

## Accessibility

- 避免文字、按鈕、欄位、pagination 互相遮蔽；長文字必須換行或縮放容器，不得截斷主要內容。
- icon-only button 必須有可辨識的 accessible name；裝飾 icon 設定 `aria-hidden="true"`。
- keyboard focus 必須清楚可見，且不得被 sticky topbar、action bar 或 modal 遮住。
- 顏色不可作為唯一狀態訊號；一般文字對比度須符合 WCAG 2.2 AA。
- 互動控制項須保有至少 24px x 24px 的有效點擊區域；一般按鈕高度由規定的 padding 與字級自然決定。

## Icons & Imagery

- Icon 一律使用 Lucide，使用 `data-lucide` 與 `lucide.createIcons()`；stroke width 維持公版的 1.8。
- icon 是功能提示，不是裝飾；table action 優先使用系統主色的 Lucide `square-pen` 等既有語言。
- 後台預設不使用 hero 攝影、插畫、裝飾性圖像或背景圖形。
- 空狀態使用 card 內的 dashed / ghost panel；圖像只在需求明確需要上傳預覽、附件或內容資料時使用。

## Design Philosophy

本公版建立在三個原則上：

1. **Operational clarity**：查詢、維護、提交與狀態在固定位置出現，讓高頻使用者不必重新學習每一頁。
2. **Controlled hierarchy**：深綠 topbar、淺色 page、白色 card 與綠色 primary action 建立穩定層級；橘色用於既有分類與次要實體操作的辨識。
3. **Composable restraint**：以可重複的 shell、pageType 與 component contract 組頁，不以 hero、漸層、大型字級或裝飾性圖像補足內容空白。

## 產出前驗收清單

### Foundations

- [ ] 色彩、間距、圓角、陰影皆使用本文件定義的 token 與 scale。
- [ ] 文字只使用 14px 或 16px，且主字體為 Noto Sans TC。
- [ ] button size 與 variant 均在矩陣內，控制項圓角為 4px。

### Shell and layout

- [ ] 具備白底 64px sidebar、80px sticky topbar、`.page` 與正確的深綠背景延伸。
- [ ] `.page` 沒有 `max-width`；sidebar navigation 沒有 scrollbar。
- [ ] detail/form/edit 的 action bar 使用正確 class，能隨 sidebar 收合或展開調整 left offset，且不遮住內容。

### Components and page type

- [ ] 已判斷正確 pageType 並產出所有必備區塊。
- [ ] list page 沒有多餘 page header card；`.table-wrap` 使用 `margin: 12px`。
- [ ] select/date 欄位沒有原生與 Lucide 的重複 icon。
- [ ] modal 不使用 action bar 或 browser alert；table、pagination、empty state 與 status badge 均符合元件 contract。
- [ ] `page.modal`：`component.modalOverlay` 是否覆蓋整個 viewport 並壓暗既有 shell；`component.modalContainer` 是否置中且寬度受限；modal 是否有 `role="dialog"`、`aria-modal` 與 `aria-labelledby`；header 關閉是否為帶 `aria-label="關閉"` 的 Lucide `x` icon button；footer 是否右對齊；必填星號與錯誤文字是否呈現；是否未以 preview panel、頁面卡片或 `window.alert()` 取代 modal runtime。

### Output and quality

- [ ] HTML、CSS、JavaScript 依預設輸出契約分離，且沒有 inline style、行內事件或功能型內嵌 script。
- [ ] 桌機 1440px 可閱讀、可操作且不重疊。
- [ ] 未輸出 hero、reference 展示文字、未授權輔助文案或第二套後台視覺。
- [ ] 完成 kit 既有 QA checklist，未通過不得作為最終交付。

## Maintenance

- 設計、元件、頁型、輸出或 QA 規則調整時，只更新本文件，再執行 `npm run generate-admin-html-specs` 與 `npm run check-admin-html-specs`。
- Token 值調整時，先更新 `sources/tokens.js` 或 `sources/typography.js`，執行 `node .github/skills/admin-html-generator-kit/scripts/extract-tokens.js` 重新生成 `generated/design-tokens.css`；若語意契約也改變，再更新本文件。
- HTML 結構或 class 實作調整時，修改 `generated/base-template.html`；若語意契約也改變，再更新本文件。
- `references/demo-visual-lock.md` 只記錄證據判讀方式，`SKILL-DETAIL.md` 只記錄維護流程，兩者都不得重述本文件的樣式規則。
- 若真實 SA 測試重複出現同類輸出偏差，記錄於 `sa-test-results.md`；只有可泛化的公版規則才回補本文件。
- 新增元件或 pageType 前，必須先定義用途、必要結構、variants、states、a11y 要求與驗收條件，避免只新增樣式片段。


---

## SA 畫面需求

請在此貼上頁面需求、欄位、操作、流程、狀態與必要截圖說明。
