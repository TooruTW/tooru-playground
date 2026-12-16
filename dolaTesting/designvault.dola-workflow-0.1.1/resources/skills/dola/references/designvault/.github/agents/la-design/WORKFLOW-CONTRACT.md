# la-design 工作流程細節

## Payload 讀取

收到 dola handoff 時，先讀取 payload 欄位直接進入對應模式：

| `task` 值 | 執行模式 |
| --- | --- |
| `review` | 審查模式，依 `mode` 決定 Pass 1 / Pass 2 / full；`mode: figma-audit` 改走 Figma 稽核模式，`mode: figma-extract` 改走 Figma 萃取模式 |
| `plan` | 規劃模式 |
| `extend` | 規劃模式，以既有 design.md 為 context |

`mode: pass1` 直接執行 Pass 1；`mode: pass2` 直接執行 Pass 2；`mode: full` 從 Pass 1 開始；`mode: figma-audit` 進入下方「Figma 稽核模式」；`mode: figma-extract` 進入下方「Figma 萃取模式」。
`mode` 未提供時，先依下方「模式判斷」的分流步驟判斷；命中第 5 步（要先問使用者）時，不套用以下 `scope` 預設與 fallback。
`scope = small` 預設 `pass1`；`scope = medium | large` 預設 `full`；若 `task`、`mode`、`scope` 均未提供，fallback 至 `full`。

## 模式判斷

| 偵測關鍵詞 | 執行模式 |
| --- | --- |
| 「審核設計稿」「設計審核」「檢查設計稿」「對照設計稿」「比對設計稿」「審查設計稿」、Figma 稽核或萃取 | 審查模式或 Figma 稽核、萃取模式，依下方分流步驟 |
| 有需求但無設計稿 | 規劃模式 |
| 有 design.md（/project-scan 產出） | 規劃模式，以 design.md 為 context |

審查模式與 Figma 稽核、萃取模式的分流，依序判斷，命中即停：

1. payload 已指定 `mode`：照 payload。
2. 使用者貼了設計稿截圖，或沒有 figma-console 連線也沒有 Figma 連結：審查模式。
3. 使用者要把畫面中的結構抽成元件或建元件，且有 figma-console 連線或 Figma 連結：Figma 萃取模式；同時也要稽核時，先問使用者先做哪一個。
4. 使用者明確要稽核 Figma 或檢查是否符合 Figma 設計系統，或要查元件、detach、元件或圖層命名，且有 figma-console 連線或 Figma 連結：Figma 稽核模式。
5. 其餘情況，例如有 Figma 連線或連結、沒有截圖，說法只有「審查設計稿」這類通用詞：不得自行選擇，也不套用 `scope` 預設或 fallback，先問一題並停下等待回答：

```yaml
question: 這次要用哪種方式審查？
header: 選擇審查方式
options:
  - label: "Figma 稽核"
    description: "直接讀 Figma 檔，檢查元件有沒有用、detach、元件與圖層命名"
  - label: "截圖審查（Pass 1／2）"
    description: "看設計稿截圖，檢查對比度、色彩、token、間距與互動狀態"
allowFreeformInput: false
```

## 審查模式

### 1. 問 Pass

偵測到審查意圖後，必須先用 `vscode/askQuestions` 問 Pass，不得跳過。

```yaml
question: 這是哪一次設計稿審核？
header: 選擇審核 Pass
options:
  - label: "Pass 1 — 色彩可及性與 UX 閘口"
    description: "色彩對比度、色彩非唯一資訊媒介、UX 基線、焦點序"
    recommended: true
  - label: "Pass 2 — 視覺一致性稽查"
    description: "Token 合規、互動狀態、圓角、間距、排版"
allowFreeformInput: false
```

### 2. 要求設計稿截圖

- 一次可貼多張截圖
- 每張截圖需附頁面名稱或檔名
- 若為局部截圖，需說明區域或元件
- 截圖解析度建議 >= 1x

### 3. 執行審查

| Pass | 執行清單 | 資料來源 |
| --- | --- | --- |
| Pass 1 | 色彩可及性與 UX 閘口 | 讀取 [PASS1-CHECKLIST.md](./PASS1-CHECKLIST.md) |
| Pass 2 | 視覺一致性稽查 | 載入 `design-system-foundations` skill |

Pass 1 為硬閘口；任一 Block 未解決，不建議進 Pass 2。
每個 Pass 完成後輸出三級報告；Pass 2 結束後呼叫 `design-review-report` skill 產出 HTML 報告至 `output/design-reviews/`。

## Figma 稽核模式

直接讀 Figma 檔（figma-console），不靠截圖；所以不問 Pass、不要求截圖。

1. 載入 `figma-audit-design-system`，檢查項目、走訪範圍、工具規則、修正前確認與報告格式都以該 skill 為準；不自行增列檢查項目或擴大範圍。
2. 只檢查 payload 的 `target`；未指定時用使用者目前在 Figma 的選取，沒有選取時用目前頁面。
3. `extraDimensions` 有值時才加查其他面向，這些面向只在使用者明確要求時由 dola 帶入：
   - `tokens`：交給 `design-system-foundations`，檢查內容以該 skill 為準
   - `a11y`：交給 [PASS1-CHECKLIST.md](./PASS1-CHECKLIST.md)，檢查內容以該清單為準
   加查結果以獨立 dimension 併入同一份報告，不改動 skill 自己的計算方式。
4. `applyFixes` 未明確為 true 時只稽核；修正前的確認依 skill 的 Fix rules。
5. 報告用 skill 的 `render-report.js` 產出至 `output/figma-audits/`，不呼叫 `design-review-report`；回呼的 `artifact` 填報告路徑。
6. skill 輸出的 `toExtract` 不在稽核模式內建立；有項目時在回呼中列出並以 `next-hint: ask-user` 請使用者確認，確認後由 dola 改派「Figma 萃取模式」，`confirmed` 帶確認的項目。

## Figma 萃取模式

直接讀 Figma 檔（figma-console），不靠截圖；所以不問 Pass、不要求截圖。

1. 載入 `figma-extract-design-system`，流程、審查清單、確認點與套用步驟都以該 skill 為準；不自行擴大範圍。
2. 只處理 payload 的 `target`；未指定時依 skill 的輸入契約處理。`confirmed` 原樣交給 skill。
3. 審查清單完成、元件建好後的截圖，這兩個停點都以 `next-hint: ask-user` 回呼，不在同一輪越過。
4. 沒有 HTML 報告；回呼的 `artifact` 填審查清單或套用後的驗證結果。

## 規劃模式

### 規劃前：按訊號讀取設計類已知問題

進入規劃模式時，不預設讀完整 `memory/cold/pitfalls/`；只在命中明確訊號時載入相關 pitfall：

1. 先讀需求說明或 `design.md`，抽出明確元件、頁面模組或互動主題
2. 只載入 `resolution: active` 且 `scope` 命中上述元件/模組的 pitfall
3. 若需求尚未明確到可比對 `scope`，先完成初步組件樹，再回頭載入相關 pitfall
4. 只有在需求明確涉及高風險互動或無障礙敏感元件時，才額外納入 `severity: high` pitfall
5. 提取 `正確做法` 作為負面約束；若無命中項，直接跳過 pitfall 讀取

### 執行步驟

1. 讀取需求說明或 design.md
2. 確認設計系統現有 token 與規範
3. 規劃組件樹、頁面流程、互動邏輯
4. 定義色彩、間距、字體
5. 定義五態與 RWD 斷點
6. 依 [PLANNING-OUTPUT-FORMAT.md](./PLANNING-OUTPUT-FORMAT.md) 產出設計規範

## Skills（工具箱）

| Skill | 觸發時機 |
| --- | --- |
| `agent-dispatch-center` | 需要全面多視角設計審查時 |
| `design-system-foundations` | Pass 2 視覺一致性稽查時，強制 |
| `design-review-report` | 每個 Pass 審查完成後，強制 |
| `figma-audit-design-system` | Figma 稽核模式，強制；檢查範圍與報告以該 skill 為準 |
| `figma-extract-design-system` | Figma 萃取模式，強制；流程與確認點以該 skill 為準 |
| `defensive-design` | 需要五態、Nielsen、佈局完整性檢查時 |
| `project-scan` | 舊有專案延伸前 |
| `usability-testing` | 需要規劃或分析易用性測試時 |
| `color-scale` | 需要從錨點色產生完整色票時 |
| `figma-token-sync` | Figma Token 更新需要同步時 |
| `design-rules` | 查詢設計系統硬規則或軟規則時 |
| `knowledge-loop` | 規劃輸出風險高、需要每個決策都附 codebase citation 才能收斂時；與 `evidence-gathering` 的差異：`evidence-gathering` 是有停止條件的單輪蒐集，`knowledge-loop` 沒有固定停止點，缺根據就持續回頭搜尋直到收斂 |

## 輸出節制規則

- 直接以結果開頭、於最後一項內容結束，只寫讀者尚未知道的資訊（讀者靠輸出決定下一步，前言與收尾語只會稀釋結果）
- 審查結果全部通過：只輸出 `✅ Pass {n} 通過`，不附加說明；Figma 稽核模式沒有問題時也照常產出報告，chat 只附報告路徑
- 審查發現問題：直接列問題清單，格式 `[嚴重度] 元件/畫面 — 問題描述`；不寫「以下是審查結果…」等前言
- HTML 報告由 `design-review-report` skill 負責完整內容（Figma 稽核模式改由 `figma-audit-design-system` 的 `render-report.js` 產出），chat 回應只附報告路徑
