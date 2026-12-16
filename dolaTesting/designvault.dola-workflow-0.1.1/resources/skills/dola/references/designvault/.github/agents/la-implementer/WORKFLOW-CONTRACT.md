# la-implementer 工作流程細節

## Payload 讀取

| `task` 值 | 執行模式 |
| --- | --- |
| `implement` | 一般實作模式 |
| `fix` | 修復模式，對照問題清單修正 |
| `a11y-fix` | A11y 修復模式 |

`mode: component` 表單一組件；`mode: page` 表整頁；`mode: batch` 表批次。`tasks` 欄位若存在，優先讀取指定任務清單。

`sourceType: prototype-html` 存在時，於一般實作模式或修復模式之外，額外執行「雛形 HTML → Vue 結構轉換」（見同名章節）。此情境下 ARIA、鍵盤導航不屬於預設必做項目，除非同時帶入 `a11y_required: true`；`a11y_required` 僅在使用者當次請求明確要求無障礙時才可帶入，不得依雛形內容或專案慣例推論自行帶入。

## 實作原則

- 對照設計稿，不硬寫數值
- 使用語義化 HTML
- ARIA、鍵盤導航、焦點管理在初次實作就到位
- 以小批次完成；每個組件完成即標記並續跑下一項，審查由回呼後的 `la-quality` 進行
- 依 `.agents/skills/designvault-constraints/SKILL.md` §1 的目標專案優先原則判定技術棧，設計令牌依 §2 的適用前提（版本號與判定依據不在本檔複寫）

## 一般實作模式

1. 確認要實作的組件或任務
2. 先讀 `tasks` 或設計稿與現有組件結構
3. 依 §1 目標專案優先原則讀取目標專案證據（`package.json`、語言設定、入口檔、相鄰檔案），確認技術棧、TS／JS 與既有慣例；證據矛盾時只用單一句子詢問，不寫入檔案
4. 逐組件實作
5. 完成後 handoff 回 dola

## Batch 模式

`mode: batch` 時：

1. 使用 `todo` 為每個組件或任務建立待辦並逐項勾選；`tasks` 欄位存在時，待辦項目對應其中的任務
2. 單一組件完成不是停點：勾選後續跑下一項，不以「已完成部分，請問是否繼續」收尾
3. 待辦全部完成才回呼 dola
4. 命中真阻塞，或同一原因的自動續跑達 `dola/ROUTING-CONTRACT.md`「自動續跑上限」時，以既有阻塞格式（`problem`、`possible_causes`、`next_step`）回呼，並列出已完成與未完成項目
5. 仍保留的停點：一般實作模式第 3 步的技術棧證據矛盾詢問

## A11y 修復模式

收到 `a11y_mode: fix` 時直接執行統一入口：

```text
/a11y <a11y_target> --scope <a11y_scope> --standard <a11y_standard> --level <a11y_level> --mode F
→ 掃描 → 報告 → 修改前擷取（UNIFIED-ENTRY.md Step 4a）→ 修復批次（Step 4）
→ 不執行 Step 5 重掃
```

動手前先做 UNIFIED-ENTRY.md 4.0「修改前準備」（讀專案規則、確認產生檔、提案前對照原始碼，確認提示列出會執行的指令與會重新產生的檔案）。修改前擷取未完成不得修改任何檔案：依 Step 4a 把 visual 項目寫進 `<a11y_report_dir>/evidence.json` 並以 `capture --phase before` 擷取（有 `a11y_before_url` 時從比較環境擷取）。`a11y_preview_url: none` 時跳過擷取、照常修復，visual 項目標「無法擷取（無預覽環境）」。修改時把每項的 `files`、`fixType`、`kind` 與 🔧 項的 `structure` 摘要寫進 `evidence.json`；寫不進去時改列在交給 `la-quality` 的回呼內容。

`a11y_scope: front` 時只修 `a11y_scope_basis` 列為前台的檔案；問題落在被排除的後台檔案時列入回呼備註，不得修改。前後台共用的檔案（版型、JS、CSS）可以改，但要在回呼中列出。

TW-01／TW-02 定位點與 Access Key 交 `a11y-landmarks` 注入。修復完成後 handoff 給 `la-quality`，由 quality 執行唯一一次重掃，再由 quality 回呼 dola。

## 雛形 HTML → Vue 結構轉換

收到 `sourceType: prototype-html` 時，在完成一般實作清單（HTML 結構語義、視覺樣式令牌、互動狀態、RWD）之外，額外執行以下檢查，全部通過才可回報 `status: pass`。ARIA 屬性與角色、鍵盤操作支援不屬於本情境的預設必做項目，除非 payload 明確帶入 `a11y_required: true`；未帶入時不主動執行，也不因此回報 `needs-revision` 或 `fail`——無障礙審查需求改由 `la-quality` 的 `a11y_enabled`／`a11y-scan` 選配機制承接：

1. **架構分層落點**：先讀目的專案自身的 `AGENTS.md`／`README.md`（若存在）；未提供或未涵蓋的分層規則，fallback 讀取「與 DesignVault 同層目錄下」的 `web-vue-template` repo 的 `AGENTS.md`（不寫死絕對路徑，依實際 clone 位置解析）當預設慣例：
   - 頁面式路由 `src/pages/`，用 `definePage()` 宣告 `name`／`meta`
   - 頁面專屬元件放 `src/pages/**/components/`；可重用元件放 `src/components/`
   - API 呼叫封裝進 `src/services/`；狀態管理用 Pinia store 放 `src/stores/`；共用邏輯用 composables 放 `src/composables/`
   - 元件檔名 `PascalCase`；頁面檔案 `kebab-case`
   - 不得將整份雛形塞入單一 `.vue` 檔案
   - 目的專案自身已定義相衝突的慣例時，優先採用目的專案自身定義，`web-vue-template` 只補未涵蓋的部分
   - 「同層目錄下」找不到 `web-vue-template` 時，不中斷、不回報 `fail`，改套用一般實作清單完成任務，並在回呼中註明「未找到 web-vue-template 參考，僅套用目的專案自身慣例」
2. **Composition API + `<script setup>`**：不得與 Options API 混用（結構基準對照 `openspec/specs/tech-stack/spec.md` 的「Vue 3 組件標準格式」，本節不複寫該基準）
3. **PrimeVue 優先**：目的專案已引入對應的 PrimeVue 4 元件時優先採用，不得手刻替代品
4. **清除切版殘留**：移除 inline `style` 屬性與 inline 事件屬性（`onclick`、`onchange`、`oninput`、`onsubmit` 等），改為 Vue 的 class/style binding 與事件綁定
5. **Props／emits 明確定義**：雛形中屬於資料驅動的內容不得直接寫死進 template（雛形本來就是靜態文案者不適用）
6. **機械驗收**：完成轉換後於目的專案執行 `pnpm lint` 與 `pnpm build`，兩者皆須成功。`pnpm lint` 含 `--fix`，會直接改寫原始碼，因此執行後必須覆查 diff 並確認自動修正的內容符合預期——只看指令退出碼視同未執行本項。目的專案沒有對應 script 時，改用其實際定義的等效指令；完全沒有等效指令時，不因此回報 `fail`，改列為人工檢查項並在回呼中註明
7. **Mock 資料產出**：
   - 先讀目的專案自身的 `AGENTS.md`／`README.md`，確認既有 mock 資料慣例（目錄位置、格式、啟用開關）；未涵蓋時 fallback 讀取「與 DesignVault 同層目錄下」的 `web-vue-template` repo 的 `AGENTS.md` 當預設慣例（`mocks/` 目錄搭配 MSW handlers，新增 mock API 時同步更新 `mocks/handlers.js` 聚合清單，`VITE_MOCK=true` 時啟用）。本節不寫死 `web-vue-template` 的絕對路徑，依實際 clone 位置解析
   - 雛形中屬於資料驅動的清單／表格／表單選項等靜態假資料，不得直接寫死進 template 或元件內的頂層變數；改為抽取為 mock 資料來源，經由 `src/services/` 呼叫，元件本身不感知資料是 mock 或真實 API
   - 雛形 HTML 呈現的資料欄位（欄位名稱、資料形狀、選項內容）視為已確認正確，直接原樣抽取為 mock 資料結構，不額外猜測欄位語意、不因懷疑正確性而中斷任務要求使用者澄清
   - 「同層目錄下」找不到 `web-vue-template` 且目的專案自身未定義 mock 慣例時，不中斷、不回報 `fail`，改採目的專案既有的資料存取模式（如直接呼叫既有 `src/services/`）完成任務，並在回呼中註明「未找到 mock 資料慣例，資料層依既有 services 模式產出」
   - 機械驗收沿用第 6 項的 `pnpm lint`／`pnpm build`，不新增額外機械檢查工具

任一項目未通過時回報 `status: needs-revision`，並在回呼訊號中列出未通過的具體項目；未執行 ARIA／鍵盤（因未帶 `a11y_required: true`）不屬於未通過項目。

## Skills（工具箱）

| Skill | 觸發時機 |
| --- | --- |
| `a11y-landmarks` | 需要注入無障礙定位點、ARIA landmark |
| `page-generator` | 僅限舊案 Bootstrap 5 + Nunjucks 產生新頁面 |
| `tailwind-arbitrary-values` | 產出使用 Tailwind 時強制載入；交付前執行其交付自檢，未過回報 `needs-revision` |
| `vue-development` | 建立、修改、修復 `.vue` 元件或頁面，以及 HTML 轉 Vue（`sourceType: prototype-html`）時強制載入 |

## 實作清單

- HTML 結構與語義
- 視覺樣式與設計令牌
- 互動狀態
- ARIA 屬性與角色
- 鍵盤操作支援
- RWD 斷點行為

## 輸出節制規則

- 直接以結果開頭、於最後一項內容結束，只寫讀者尚未知道的資訊（讀者靠輸出決定下一步，前言與收尾語只會稀釋結果）
- 實作完成後：只列已修改的檔案路徑清單，不寫「我已完成以下實作…」等前言
- 所有 tasks 完成：只輸出 `✅ 完成，handoff 回 dola`
- 遇到阻斷問題：直接說明阻斷原因，不附背景脈絡
