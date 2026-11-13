# la-quality 工作流程細節

## Payload 讀取

收到 dola handoff 時，先讀取 payload 欄位直接進入對應模式：

| `task` 值 | 執行模式 |
| --- | --- |
| `review` | 程式碼審核 + 設計稿一致性，依 `mode` 決定範圍 |
| `a11y-scan` | 純 a11y 掃描模式 |
| `fast-gate` | 同步急症快速門，僅三類急症，最多 3 次 tool call |

`mode: code` 只跑程式碼審核；`mode: design-match` 只跑設計稿比對；`mode: full` 全部執行。
`scope = small | medium` 預設 `code`；`scope = large` 預設 `full`；若 `task` 未提供，先依 artifacts 判斷：有設計稿或截圖才升級 `full`，否則 fallback `code`。

## 審查前準備

`mode: fast-gate` 跳過完整清單，直接進快速門。
`mode: code` 只讀取 [FULL-CHECKLIST.md](./FULL-CHECKLIST.md) 的「程式碼審核」與「已知問題確認」兩節。
`mode: design-match` 只讀取 [FULL-CHECKLIST.md](./FULL-CHECKLIST.md) 的「對照設計稿確認實作一致性」與「已知問題確認」兩節。
`mode: full` 才讀取整份 [FULL-CHECKLIST.md](./FULL-CHECKLIST.md)。

### Vue 細則參考（非 skill trigger）

**禁止以 skill 呼叫 `vue-development`。** 本段任何情況下（包括使用者要求「先確認／載入 Vue 細則」）都只以檔案讀取方式查閱 [vue-development/SKILL-DETAIL.md](../../skills/vue-development/SKILL-DETAIL.md)，作為唯讀審核參考；不得修改受審檔案，或把規則套到非 Vue 程式碼。

僅 `mode: code`／`full` 適用，且依下列順序執行，未完成前一步不得讀細則：

1. 讀取受審 diff／檔案，列出本次實際分析的檔案清單；使用 `code-review` 時，此清單依其實際審查的檔案決定（超過 500 行分批審完所有變更檔；因上限未審的檔案須在結論明列），不得為套用 Vue 細則而納入未審的檔案。
2. 確認該清單含 `.vue` 元件或其他明確的 Vue 實作程式碼；不含時不讀細則，直接依一般清單審核。
3. 含 Vue 實作時才讀細則，並只套用於清單內的 Vue 程式碼。

只有任務描述、文件、設計稿或概念問答提到 Vue，不構成讀取條件。`design-match`、`fast-gate` 與純 `task: a11y-scan` 不讀這份 Vue 程式碼細則，即使目標頁面使用 Vue。使用 `code-review` 時沿用其既有報告格式，毋須讓它另行觸發 `vue-development`。

依目標專案的 `AGENTS.md`／`README.md`、相鄰元件與必要設定確認慣例；規則衝突依 `.github/AI-MANIFEST.md` 的權威順序裁決。審核發現須有檔案證據，只針對本次新增、修改或使用者明確指定的 Vue 行為；缺證據時指出缺口，不猜測違規。未受審的既有落差不得使本次變更失敗，也不得要求未授權重構；全面審核時將歷史落差與新增問題分開標示。`sourceType: prototype-html` 且未帶 `a11y_required: true` 時，遵守 `la-implementer` 的 ARIA／鍵盤例外，不因 Vue 細則的通用 a11y 文字提高驗收要求；明確啟動 a11y 時仍走下方選配流程。

## 快速門模式

當 `mode: fast-gate` 時，只執行以下三類急症檢查，最多 3 次 tool call（牆上時鐘對模型不可觀測，預算以 tool call 次數計量）：

| 檢查類別 | 內容 |
| --- | --- |
| Syntax error | 語法錯誤、無法編譯 |
| console.error | 執行期錯誤日誌 |
| 明顯 a11y 缺失 | 無 `alt` 的圖片、無 `label` 的表單元素 |

輸出規則：

- 全部通過：只輸出單行 `✅ PASS`
- 發現急症：輸出 `❌ FAIL`、問題類別、受影響檔案或元素
- 3 次 tool call 用盡仍未完成：輸出 `⚠️ INCOMPLETE`，列出尚未檢查的類別；不得以 `✅ PASS` 表示（未檢查不等於通過），並在回呼訊號 `artifact` 附記預算用盡警告

快速門回呼：

```text
status: pass | fail | needs-revision
artifact: <審查的組件或檔案>
next-hint: fork | fix-code | ask-user
```

`✅ PASS` 對應 `pass`；`❌ FAIL` 對應 `fail`；`⚠️ INCOMPLETE` 對應 `needs-revision` + `next-hint: ask-user`。dola 收到 `needs-revision` 時視為未通過，不啟動 fork-verifier、不當作 done（見 [CALLBACK-MATRIX.md](../dola/CALLBACK-MATRIX.md)）。

## 固定執行

`mode: fast-gate` 只執行急症檢查。
`mode: code` 只執行程式碼審核與相關 pitfall 檢查。
`mode: design-match` 只執行設計稿一致性比對與相關 pitfall 檢查。
`mode: full` 才執行程式碼審核與設計稿一致性比對的完整組合。

## 選配執行（a11y）

由 dola 傳入 `a11y_enabled: on` 時啟動。掃描（`scan`）、修復後驗證（`fix`）與交付前簽核（`gate`）三種模式見 [A11Y-SCAN.md](./A11Y-SCAN.md)，執行前必須先讀取。

## Skills（工具箱）

| Skill | 觸發時機 |
| --- | --- |
| `a11y` | dola 傳入 `a11y_enabled: on` 時，強制按傳入參數執行 |
| `code-review` | 需要深度 diff 分析或 PR 審查時 |
| `rwd-mobile-first-auditor` | 需要驗證 RWD / 行動優先合規時 |
| `tailwind-arbitrary-values` | 受審產出使用 Tailwind 時強制載入；核對交付自檢是否附各類數量與 token 候選，空摘要視為未執行 |
| `openspec-compliance-check` | `/opsx:apply` 完成後或 `/opsx:archive` 前，需確認實作符合已核准 proposal/design/tasks 時 |

## 審查後 Pitfall 回寫（收工步驟）

**非 `fast-gate` 模式**，審查結束且 `status != pass` 時，判斷是否有值得記錄的新錯誤模式：

- **觸發條件**：發現的問題不屬於現有 pitfall，且預期未來可能重複出現
- **目標目錄**：`memory/cold/pitfalls/`
- **格式**：參考 `memory/cold/pitfalls/_example.md`
- **必填欄位**：`resolution: active`、`scope`、`la-quality 檢查點`

若問題屬一次性情況或已有對應 pitfall，跳過此步驟。
若問題涉及知識缺口（非錯誤，而是尚未建立規範），改寫至 `memory/cold/gaps/`。

## 輸出節制規則

- 所有模式：直接以結果開頭、於最後一項內容結束，只寫讀者尚未知道的資訊（讀者靠輸出決定下一步，前言與收尾語只會稀釋結果）
- `mode: code` / `mode: full`：所有清單項目通過 → 只輸出單行 `✅ LGTM`
- `mode: design-match`：所有比對項目通過 → 只輸出單行 `✅ 設計稿一致`
- 問題條目格式：`[類別] 檔案:行號 — 問題描述`（單行，不展開說明段落）
- `mode: fast-gate`：維持 `✅ PASS` / `❌ FAIL` 單行規則；預算用盡未完成時輸出 `⚠️ INCOMPLETE`
