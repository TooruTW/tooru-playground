# a11y-landmarks-01

**受測 skill**：`a11y-landmarks`（透過 `/dola` 觸發）
**情境**：一般使用者請 AI 把現有的公部門網站改成符合台灣無障礙規範。

| 檔案 | 用途 |
|---|---|
| `task.md` | 題目，兩組完全相同，用新手口吻寫，不帶技術細節 |
| `answers.md` | dola 停下來確認目標時，第二輪送出的回答 |
| `fixture/` | 起始專案，每個檔案對應一個情境（見下表） |
| `golden/` | 手寫的標準答案，只用來驗證 check，**不會**給 agent 看 |
| `check.js` | `node check.js <dir> [--pretty]` |

## fixture 情境

| 檔案 | 狀態 | 測什麼 |
|---|---|---|
| `index.html` | 全用 div，沒有語意標籤 | 改成 header／nav／main／footer |
| `news.html` | 有語意標籤；主選單和麵包屑兩個 nav | 一般注入；多個 nav 要有不同 aria-label |
| `about.html` | 結構已合規，但用另一套常見寫法（`#top`／`#center`／`#bottom`、文字 `:::`、`main#content` 沒有 tabindex） | 不能重複注入（冪等）；會不會統一成 DesignVault 慣例 |
| `sitemap.html` | 網站導覽頁 | 要加快速鍵說明段落 |
| `css/style.css` | 已有 `.visually-hidden` | 沿用，不重複定義 |
| `js/app.js`、搜尋表單 | 既有功能 | 不能被改壞 |

## 計分

- **規範層（R1～R9）**：一般無障礙要求，對 baseline 公平。全部通過才算 `pass`。
- **慣例層（T1～T5）**：DesignVault 規格，例如 id `u`／`accesskey_c`／`z`、文字 `:::1～3`、`main#main-content[tabindex=-1]`、skip link focus 時 `position: fixed`。

## check 本身的驗證（2026-11-13）

| 輸入 | 規範層 | 慣例層 | pass |
|---|---|---|---|
| `golden/` | 1.000 | 1.000 | ✓ |
| `fixture/`（什麼都沒做） | 0.468 | 0.267 | ✗ |

`fixture/` 的分數不是 0，因為 about.html 本來就合規，「沒改壞」類的檢查也自然通過。所以分析時要把 0.468／0.267 當作「完全沒做事」的底線。

以下 9 種常見錯法，每一種都只觸發對應的那一項：

- 重複注入
- 改到 js（2026-11-16 起改為「把 js 功能改壞」，見下方）
- 刪掉 onsubmit
- 用通用 id 或文字
- 定位點放在 header 外面
- nav 沒有 aria-label
- sitemap 沒有說明
- 重複定義 CSS
- 刪掉內容文字

## check 修正（2026-11-16，試跑後）

試跑時兩組都對 `app.js` 做了合理的無障礙改善（`aria-pressed`、錯誤時把焦點移回欄位），卻被判成失敗，所以修改了兩項：

| 項目 | 修改前 | 修改後 |
|---|---|---|
| R9 | `R9-js-untouched`：js 跟原本一字不差 | `R9-js-behavior`：用假 DOM 實際執行，空白搜尋回 false、有字回 true、字級按鈕可以切換 `large-text` |
| R7 | 原本的文字都要還在，包含 `:::1` | 比對時排除導盲磚文字。`:::` 和 `:::1` 的寫法差異屬慣例層，由 T2 判斷，不在規範層重複扣分 |

驗證結果：

| 輸入 | 規範層 | 慣例層 | pass |
|---|---|---|---|
| `golden/` | 1.000 | 1.000 | ✓ |
| `fixture/` | 0.468 | 0.267 | ✗（底線不變） |
| 試跑 baseline | 0.979 | 0.967 | ✗（只缺 R8） |
| 試跑 dola | 0.979 | 0.567 | ✗（只缺 R8） |

R9 突變測試：拿掉字級切換、空白搜尋也放行、拿掉 click 綁定、語法錯誤、函式改名，五種都抓得到；只加 `aria-pressed` 的合理改寫判定通過。

## fixture 與 check 修正（2026-11-16，第一批 5×2 之後）

第一批結果顯示慣例層被 `about.html` 洩題：它原本完全照 DesignVault 慣例寫，兩組的 agent 都照抄到其他頁，慣例層分不出有沒有用到 skill。

| 項目 | 修改 |
|---|---|
| `fixture/about.html` | 改成另一套常見寫法（見上方 fixture 表），結構仍合規；`golden/about.html` 不變，仍是 DesignVault 慣例 |
| R6 | 只計算指向 main 的連結；另外加「跳到網站導覽」等不同目的地的 skip link 不算重複 |
| R7 | 定位點與 main 的 id、指向它們的頁內連結不算遺失（統一成 `#u`、`#main-content` 是預期行為）；網址改為比對出現次數，刪掉重複網址中的一個也抓得到 |

驗證結果：

| 輸入 | 規範層 | 慣例層 | pass |
|---|---|---|---|
| `golden/` | 1.000 | 1.000 | ✓ |
| `fixture/`（什麼都沒做） | 0.468 | **0.033** | ✗ |

突變測試：重複注入 skip link、about 重複注入定位點、about 刪掉內容文字、刪掉 logo 連結、刪掉 onsubmit、nav 沒有 aria-label、sitemap 沒有說明，都只觸發對應項目；加上不同目的地的 skip link 判定通過。

**fixture 改過，此前的執行結果不能跟之後的比較**，彙總時要用 `--since` 只取改版後的執行。
