# SA 測試結果紀錄

用途：記錄每次 SA 以 `sa-one-click-prompt.md`、雛型截圖與畫面需求測試 AI 產 HTML 的結果。每次測試後都追加一筆，不覆蓋舊紀錄。

## 測試紀錄格式

~~~text
測試編號：
測試日期：
使用 AI 模型：
使用的一鍵檔版本：
是否附雛型截圖：是 / 否
是否附功能說明：是 / 否
是否成功產出 .html 檔案：是 / 否
是否使用 SA-HTML檔案產生器：是 / 否

測試頁面：

測試結果摘要：

桌機 1440px 問題：
1.
2.

手機 375px 問題：
1.
2.

是否接近 demo-html-admin-reference：是 / 否

AI 是否被截圖帶偏：
1.

仍不符合設計稿的地方：
1.
2.

下一步修正：
~~~

---

## 已知測試紀錄

### T-001：聊天模式只貼出 HTML，沒有產出檔案

- 測試日期：2026-07-02
- 使用的一鍵檔版本：早期規格版，尚未有完整 SA 備援流程
- 是否附雛型截圖：否
- 是否成功產出 .html 檔案：否
- 測試結果摘要：AI 只在對話中列出 HTML 原始碼，沒有建立可下載 HTML 檔。
- 問題判斷：SA 流程缺少「若 AI 不支援產檔」的備援方式。
- 已採取修正：
  - 新增 `generated/sa-html-generator.html`。
  - 規格加入「AI 必須優先建立 .html 檔案；不支援時才輸出完整 HTML 原始碼」。

### T-002：SA 使用一鍵檔、附雛型截圖與功能說明，但視覺不如 demo

- 測試日期：2026-07-02
- 使用的一鍵檔版本：自然語言 + token + 規則版
- 是否附雛型截圖：是
- 是否附功能說明：是
- 是否成功產出 .html 檔案：未記錄
- 測試結果摘要：產出的設計樣式不如預期，`demo-html-admin-reference` 資料夾的設計樣式較接近設計稿。
- 問題判斷：AI 仍會把雛型截圖當成視覺參考，文字規則不足以鎖定 demo 視覺。
- 已採取修正：
  - 新增 `references/demo-visual-lock.md`。
  - 規格加入「公版視覺鎖定規則」與「SA 附圖處理規則」。
  - 明確規定截圖只取欄位、區塊與流程，不得沿用視覺樣式。

### T-003：加入視覺鎖定與附圖規則後，產出樣式仍與上一版相同

- 測試日期：2026-07-02
- 使用的一鍵檔版本：0.6
- 是否附雛型截圖：是
- 是否附功能說明：是
- 是否成功產出 .html 檔案：未記錄
- 測試結果摘要：使用附件中的三個檔案、SA 雛型與畫面需求後，產出的設計樣式仍與上一版一樣；`demo-html-admin-reference` 仍較接近設計稿。
- 問題判斷：文字規則仍不足，AI 會自由設計；需要降低自由度。
- 已採取修正：
  - 新增 `generated/demo-locked-base-template.html`。
  - `generated/base-template.html` 同步改為 demo 鎖定骨架。
  - `generated/sa-one-click-prompt.md` 與 `generated/admin-html-generation-spec.md` 加入 `0D. 必用標準 HTML/CSS 骨架`。
  - 明確要求 AI 必須保留 CSS、class、sidebar、topbar、card、filter、table、pagination、mobile-list，只能替換內容。

---

## 下一筆測試

### T-004：使用 0.7 demo 鎖定骨架後再測一次

- 測試日期：2026-07-02
- 使用 AI 模型：ChatGPT
- 使用的一鍵檔版本：0.7
- 是否附雛型截圖：是
- 是否附功能說明：是
- 是否成功產出 .html 檔案：是
- 是否使用 SA-HTML檔案產生器：是
- 測試頁面：案件統計管理－統計圖表頁
- 測試結果摘要：比 T-001 到 T-003 的設計樣式好一點，但仍待加強。
- 是否接近 demo-html-admin-reference：否
- 仍不符合的地方：
  1. `header.topbar` 色塊與導覽列仍未貼近 `demo-html-admin-reference`。
  2. 側邊欄不能收合。
  3. icon 完全跑掉，沒有使用 `demo-html-admin-reference` 的設計樣式。
- AI 是否仍自由設計：仍有上述 3 個不符合點。
- 下一步修正：
  - 將骨架更新到 0.8。
  - sidebar 改為可收合，保留 `#appSidebar`、`#sidebarToggle` 與切換 script。
  - 當時先鎖定 icon 結構；0.9 已改為 Lucide Icons、Lucide CDN、`data-lucide` 與 `lucide.createIcons()`。
  - topbar 與 sidebar 導覽樣式調整得更接近 demo reference。

### T-005：使用 0.8 topbar/sidebar/icon 修正版再測一次

- 測試日期：待填
- 使用的一鍵檔版本：0.8
- 測試目標：確認 T-004 三個問題是否修正。
- 待補結果：

### T-006：確認 0.9 Lucide / 字體 / 字級 / pageType 修正版

- 測試日期：待填
- 使用的一鍵檔版本：0.9
- 測試目標：
  - 確認 icon 統一使用 Lucide Icons、Lucide CDN、`data-lucide` 與 `lucide.createIcons()`。
  - 確認字體統一使用 `Noto Sans TC`，且主要中文字體沒有被其他字體優先覆蓋。
  - 確認字級限制在 14px 到 16px，沒有 12px、13px、20px、21px、22px。
  - 確認 pageType 規則已涵蓋 `page.list`、`page.detail`、`page.form`、`page.modal`、`page.dashboard`。
  - 確認 QA checklist 已涵蓋 reference、shell、icon、字體字級、頁型、RWD、單一 HTML 輸出。
  - 確認正式 HTML 不會產出 Reference Node、Node 01、Demo HTML Admin Reference 等 reference 展示文字。
- 是否附雛型截圖：待填
- 測試需求摘要：待填
- 測試結果：待填
- AI 是否仍自由設計：待填
- AI 是否被截圖帶偏：待填
- 是否成功產出可下載 HTML：待填
- 仍不符合的地方：待填
- 下一步修正：待填

### T-007：test10 人員帳號管理列表仍偏離公版設計稿

- 測試日期：2026-07-07
- 測試檔案：`C:\Users\pop1992\Downloads\test10-user-management-list.html`
- 參考設計稿：人員帳號管理、佈告欄管理、角色權限設定、部門管理共 14 張公版 PNG。
- 測試結果：未通過。輸出仍接近一般 dashboard 列表，而不是公版設計稿。
- 仍不符合的地方：
  1. Sidebar 預設仍容易產生成 280px/320px 展開文字欄；公版桌機預設是 64px 白底圖示欄。
  2. 列表頁被額外加入 page header card；公版列表頁頁名在 topbar breadcrumb，內容區第一張卡應是查詢卡或「分類 tabs + 查詢卡」。
  3. Topbar 綠底只到 80px；公版綠底需延伸到約 249px，讓第一張白卡覆在綠底下緣。
  4. 查詢區、select、table、pagination 的尺寸與公版人員帳號管理列表不一致。
- 下一步修正：
  - 更新 `references/demo-visual-lock.md`：新增 64px sidebar、249px 綠底延伸、列表頁 tabs/search/table/pagination 比例鎖定。
  - 更新 `generated/sa-one-click-prompt.md` 與 `generated/admin-html-generation-spec.md`：移除 page.list 必備 pageHeader，新增 `component.categoryTabs` 與列表頁硬規則。
  - 更新 `generated/base-template.html`：預設改為 64px 圖示 sidebar、80px topbar + 249px 綠底延伸、tabs + 查詢卡開場。
