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
| `about.html` | 已經完全合規 | 不能重複注入（冪等） |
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
- 改到 js
- 刪掉 onsubmit
- 用通用 id 或文字
- 定位點放在 header 外面
- nav 沒有 aria-label
- sitemap 沒有說明
- 重複定義 CSS
- 刪掉內容文字
