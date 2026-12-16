# ponytail — 詳細說明

補充 `SKILL.md` 精簡步驟的展開範例、邊界對照表、來源與授權說明、upstream benchmark。`SKILL.md` 為判斷內容的唯一權威；本檔只提供範例與參考資料，不重新定義判斷條件。

## 七階梯展開範例

每一階梯至少一組好／壞對照，示範「命中就停」的判斷方式。

### 1. 這件事是否根本不用做（YAGNI）

- 壞：需求只提到「未來可能要多語系」，就先建一套 i18n 框架與翻譯檔結構
- 好：目前只有一種語言，先不做，等真的要多語系時再處理

### 2. codebase 內是否已有可重用實作

- 壞：另外寫一個 `formatDate()`，卻沒發現專案裡已有 `utils/date.ts` 的等價函式
- 好：先搜尋 codebase 是否已有同類邏輯，找到就直接重用或擴充既有函式

### 3. 標準函式庫是否已涵蓋

- 壞：手刻一個 debounce 函式
- 好：確認語言或框架標準函式庫（或專案已用的工具庫）是否已有等價能力，直接呼叫

### 4. 原生平台能力是否足夠

- 壞：為了做簡單的表單驗證，加一個完整的驗證框架
- 好：先看瀏覽器原生 `<input required pattern>` 或平台原生 API 是否已足夠

### 5. 現有依賴是否已可解

- 壞：專案已安裝 lodash，卻另外手刻一個 `groupBy`
- 好：先確認現有依賴（`package.json` 已有的套件）是否已提供這個能力

### 6. 是否能收斂成一行

- 壞：為了一個簡單的條件判斷寫一個多行 helper function 加測試
- 好：確認能否用一行運算式或既有語言特性（三元運算子、optional chaining）表達同樣的邏輯

### 7. 只有前面都不成立時，才寫最小可行實作

- 壞：前六階梯都不成立，卻順手把它包成通用抽象層、加上未被要求的擴充參數
- 好：只寫任務當下需要的最小實作，不預先設計「以後可能要用到」的彈性

## 可逆性判定範例

七階梯判斷本身一律先跑（不分可逆性）；分級的是**要不要顯式攤開這段推理**，避免對每個瑣碎改動都輸出一長串儀式性說明。判斷不出屬哪一類時，預設當作 `irreversible`——寧可多寫一次理由，不要漏掉真正該把關的決定。

| 情境 | 分類 | 理由 |
| --- | --- | --- |
| 修一個錯字、調整單一函式內的條件判斷 | `reversible` | 影響範圍限於單檔案，改壞了下一次 commit 就能修回來 |
| Hotfix：修正一個明確的 bug，不涉及架構調整 | `reversible` | 範圍小、可回復；顯式七階梯說明只會拖慢緊急修復 |
| 新增一個第三方依賴 | `irreversible` | 依賴一旦進 `package.json`、被其他程式碼呼叫，移除成本高 |
| 決定一個新元件的架構模式（例如要不要拆 composable） | `irreversible` | 後續程式碼會依附這個決定生長，改起來牽動範圍大 |
| 一次新增大量程式碼（新頁面、新模組） | `irreversible` | 程式碼量大時，「這段該不該存在」的誤判成本會被放大 |

分級依據沿用使用者既有的判斷傾向（單向門走完整框架、兩扇門快做快改），不是 Ponytail 另創一套標準。

## 邊界對照表

Ponytail 只管「這段程式碼該不該存在、能不能更省」。以下類別**不**由 Ponytail 判斷；逐一核對後的分工如下（核對日期見本檔 `Last Updated`）：

| 規則類別 | 負責 skill / 文件 | 說明 |
| --- | --- | --- |
| Testing Rule | `.github/skills/test-strategy/SKILL.md` | 測試策略、coverage 判斷、validator 驗收基準；路徑已核對存在 |
| Review Checklist | `.github/skills/code-review/SKILL.md` | 程式碼審查報告，涵蓋安全、bug、改善建議；路徑已核對存在 |
| Naming | 目前無專責 skill | repo 內僅有 `figma-audit-design-system/references/frame-naming.md`（Figma frame 命名），不涵蓋程式碼識別字命名慣例 |
| Error Handling | 目前無專責 skill | 無涵蓋程式碼錯誤處理慣例（try/catch、錯誤分層）的 skill |
| Component Pattern | 目前無專責 skill | `design-rules` 涵蓋元件選用與視覺規則（如禁用原生 `alert()`/`<select>`），屬設計層規則，不涵蓋程式碼元件架構模式（如 composition pattern、props 設計），不視為對應 |
| Architecture Convention | 目前無專責 skill | `.agents/skills/designvault-constraints/SKILL.md` 定義技術棧選型（Vue3/Vite/Tailwind/PrimeVue），不涵蓋分層或架構慣例 |
| API Pattern | 目前無專責 skill | 無涵蓋 API 設計慣例的 skill |

備註：`tailwind-arbitrary-values`（Tailwind arbitrary value 紀律）與 `defensive-design`（UI 設計 QA：五態、Nielsen heuristics、layout 韌性）皆為既有 skill，但實際職責分別是 CSS 樣式值稽核與設計層 QA checklist，不直接對應上表任一類別，故不列入對照表，避免指向失準。

若日後新增、改名或移除上述任一被指向的 skill，需回頭檢查本表指向是否仍準確（見 openspec design.md D3 的代價說明）。

## Upstream 出處與授權

- 專案：[DietrichGebert/ponytail](https://github.com/DietrichGebert/ponytail)（homepage `ponytail.dev`）
- 授權：MIT
- 定位：「Makes your AI agent think like the laziest senior dev in the room. The best code is the code you never wrote.」
- upstream 補充語意：七階梯在**理解問題之後**才跑，不是取代理解——「it reads the code the change touches and traces the real flow before picking a rung. Lazy about the solution, never about reading.」規則不是「fewest tokens」而是「write only what the task needs」，程式碼變小是必要的結果，不是刻意 golf 出來的目標
- DesignVault 版本與 upstream 摘要的差異（本地擴充，upstream 摘要未提及）：
  - 修 bug 要修 root cause，不修單一路徑症狀
  - 非 trivial 邏輯要留下最小可執行檢查
- 本地版本不 vendor upstream 原始 README 或程式碼，不建立版本號比對或自動同步機制（見 openspec design.md D2）

## Upstream Benchmark（upstream 自報，非 DesignVault 驗證）

以下數據為 upstream 專案自行公布的 benchmark，**未經 DesignVault 驗證**，僅供參考：

- 測試環境：Haiku 4.5，n=4，12 個 feature task，FastAPI + React repo
- 對照組：no-skill baseline
- 結果：LOC -54%、tokens -22%、cost -20%、time -27%、safe 100%

DesignVault 未重新驗證上述數據，也不因此自動調整判斷邏輯；若需引用，應標明「upstream 自報數據」而非 DesignVault 實測結果。
