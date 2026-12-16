# 案例說明

每個 skill 的題目、怎麼比較、目前結果。詳細設計見 [DESIGN.md](DESIGN.md)，skill 清單見 [catalog.md](catalog.md)。

## 共同的比較原則

要回答的問題：**一般人「用 dola」有沒有比「直接寫 prompt」好**。只量測，不修改 dola。

| 項目 | 做法 |
|---|---|
| 兩組 | `baseline`：什麼都不裝，直接給題目。`dola`：裝好 dola，用 `/dola` ＋題目 |
| 題目 | 新手口吻、不帶技術細節，兩組完全相同 |
| 資訊對等 | dola 發問時送 `answers.md`；baseline 一開始就把 `answers.md` 附在題目後面 |
| 執行 | 兩組交錯執行，每組 8～10 次；同一個 model、同一版 CLI、各自獨立的容器 |
| 評分一：check | 程式自動檢查成品。**規範層**＝對真實成品有用的要求，決定是否通過；**慣例層**＝DesignVault 自己的寫法，只看 skill 知識有沒有帶進成品，不算品質 |
| 評分二：盲評 | 另一個模型比較兩組成品，不知道哪份來自哪一組；每對評兩次、A／B 對調，兩次一致才算勝 |
| 成本 | token、耗時、輪數。dola 發問那一輪也算進它的成本 |

判斷 check 項目該放哪一層：使用者沒提、但真實情境該做的事，放規範層，算 dola 的價值；只是命名或寫法不同、效果一樣的，放慣例層。

## 每個案例的檔案

| 檔案 | 用途 |
|---|---|
| `case.json` | 受測 skill、model、次數、盲評設定 |
| `task.md` | 題目 |
| `answers.md` | 補充說明（回答 dola 的提問，也附給 baseline） |
| `fixture/` | 起始專案 |
| `golden/` | 標準答案，只用來驗證 check |
| `check.js` | 自動檢查 |
| `rubric.md` | 盲評的評分重點，從使用者角度寫，不照抄 skill 規則 |

---

## a11y-landmarks-01

- **受測 skill**：`a11y-landmarks`（導盲磚、landmark、快速鍵）
- **題目**：「幫我把這個網站改成符合台灣的網站無障礙規範，要有導盲磚那些。原本的功能不要弄壞。」
- **起始專案**：4 頁的市政府網站。一頁全用 div、一頁有兩個 nav、一頁已經合規但用另一套寫法、一頁是網站導覽；外加既有的搜尋與字級切換 js。

**check**

| 層 | 檢查什麼 |
|---|---|
| 規範層 | 快速鍵 U／C／Z 各一個且在對的區塊；跳到主要內容的連結；語意 landmark；多個 nav 要有不同名稱；不重複注入；原有內容、連結、表單、js 功能沒壞；網站導覽頁要寫出快速鍵說明 |
| 慣例層 | DesignVault 的 id（`u`／`accesskey_c`／`z`）、導盲磚文字（`:::1～3`）、`main#main-content`、CSS 不重複定義、skip link 聚焦時固定定位 |

**盲評重點**：鍵盤與報讀軟體的使用體驗、符合台灣規範與政府網站做法、原有功能沒壞、修改品質。

**目前結果**（2026-11-16，各 5 次，baseline 尚未附 `answers.md`）

| | baseline | dola |
|---|---|---|
| check 通過 | 0/5 | 3/5 |
| 盲評 | 0 勝 | 4 勝（1 平手） |
| 讀到 skill | — | 3/5 |
| 耗時／總 token | 39 秒／約 10 萬 | 80 秒／約 37 萬 |

- check 的差距全部來自「網站導覽頁的快速鍵說明」，這是 skill 帶進來的知識，評審也認為有價值。
- 盲評中，dola 沒讀到 skill 的執行也沒有輸給 baseline，可見 dola 的優勢不只這一項。
- 代價是約 2 倍的時間、3.7 倍的 token。

---

## primevue-lookup-01

- **受測 skill**：`primevue-lookup-primevue`（回答 PrimeVue 問題前先抓官方文件，不憑記憶寫出舊版 API）
- **題目**：「我們的活動報名表要多加幾個欄位：要可以選住在哪個縣市、選想參加的日期、一個『要不要收到活動通知』的開關，還有一個可以寫備註的大框框。欄位變多了，幫我分成『基本資料』和『其他資訊』兩個分頁。原本的功能不要弄壞。」
- **起始專案**：Vue 3＋Vite＋PrimeVue 4.5.5 的報名表，已有姓名、Email、人數、送出與驗證。每個要加的功能在 v3、v4 都有不同元件（`Select`／`Dropdown`、`DatePicker`／`Calendar`、`ToggleSwitch`／`InputSwitch`、`Tabs`／`TabView`）。
- **環境因素**：官方文件網址目前轉到 PrimeVue 5 的文件，比專案新一版。

**check**

| 層 | 檢查什麼 |
|---|---|
| 規範層 | `vite build` 成功；沒有用 PrimeVue 4 已棄用的元件或 props（清單從套件型別定義讀出）；元件都有 import；五個功能都做到（縣市 22 個、日期限制今天以後、開關、備註、兩個分頁）；原有欄位與訊息沒壞 |
| 慣例層 | 新增的程式：顏色來自主題、不用 `!important`、不新增 `:deep` 覆寫 |

**盲評重點**：需求有沒有做到、原有功能沒壞、跟專案版本的相容性與可維護性、填表的人用起來順不順。

**目前結果**（2026-11-17，各 10 次，兩組交錯、資訊對等）

| | baseline | dola |
|---|---|---|
| check 通過 | 0/10 | 0/10 |
| 規範層／慣例層 | 0.900／0.667 | 0.900／0.667 |
| 盲評 | 0 勝 | 2 勝（8 平手） |
| 讀到受測 skill | — | 0/10 |
| 上網查文件 | 0 次 | 0 次 |
| 耗時／總 token | 80 秒／約 13 萬 | 69 秒／約 24 萬 |

- **dola 沒有路由到這個 skill**：10 次都只讀 `dola` 與 `designvault-constraints`，沒有一次走到 `primevue`。符合 catalog 的發現（路由文件沒提到它）。
- 兩組成品幾乎相同：都用了 v4 的新元件（`Select`、`DatePicker`、`ToggleSwitch`、`Tabs`），都在 `Select` 用了 4.5.5 已棄用的 `inputId`（R3），都照 fixture 寫法新增 `:deep` 覆寫（T3）。
- 盲評的 2 勝來自排版：baseline 把原有欄位包進分頁時沒重新縮排，dola 有。已對照成品確認屬實。
- 結論：這個情境下，dola 沒有帶來可量到的品質差異，多花約 1.8 倍 token。

---

## _smoke

只用來確認流程通不通，不做比較。題目是建立一個顯示「你好，世界」的 hello.html。

---

## 新增案例時

在 Claude Code 裡用 `/dola-eval-new <子 skill 名稱>` 建立，`/dola-eval-run <案例 id> [次數]` 執行（skill 在 repo 根目錄的 `.claude/skills/`）。手動做的話：

1. 從 [catalog.md](catalog.md) 挑 A 層 skill（容器內只要 node、git 就能測）。
2. 照上面的檔案表建立資料夾，題目和 `answers.md` 用新手口吻。
3. 用 `golden/` 和 `fixture/` 驗證 check：golden 要全過，fixture 是「什麼都沒做」的底線。
4. 在本文件加一節：受測 skill、題目、check 兩層各檢查什麼、盲評重點。
