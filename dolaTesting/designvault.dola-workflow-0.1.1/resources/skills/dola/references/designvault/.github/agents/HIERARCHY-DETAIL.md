# Agent Hierarchy — 詳細規則

快速參考見 [HIERARCHY.md](./HIERARCHY.md)。

---

## 合法 Handoff 路徑矩陣

| 發起 Agent              | 合法 handoff 目標  | 備注                                 |
| ----------------------- | ------------------ | ------------------------------------ |
| `dola`                  | 任意 Layer 1 agent | Layer 0 無限制                       |
| `dola`                  | `fork-verifier`    | 背景啟動，next-hint: fork 時觸發     |
| `la-design`             | `dola`             | 完成後回呼，不自行路由               |
| `demo-html-generator`   | `dola`             | 完成後回呼，不自行路由               |
| `project-html-extender` | `dola`             | 完成後回呼，不自行路由               |
| `la-planning`           | `dola`             | 完成後回呼，不自行路由               |
| `la-implementer`        | `dola`             | 完成後回呼，不自行路由               |
| `la-quality`            | `dola`             | 完成後回呼，不自行路由               |
| `fork-verifier`         | `dola`             | 結束時回呼：通過回終態信號，發現問題回問題清單（對使用者 Silent on Pass） |

---

## la-quality 執行矩陣

| invocation mode | thinking | model   | 執行預算    |
| --------------- | -------- | ------- | ----------- |
| `fast-gate`     | `low`    | `fast`  | 3 次 tool call |
| `code`          | `medium` | `smart` | 無限制      |
| `design-match`  | `medium` | `smart` | 無限制      |
| `full`          | `medium` | `smart` | 無限制      |

---

## dola needs-revision 路由決策

| 問題類型         | dola 路由             |
| ---------------- | --------------------- |
| 程式碼問題       | 退回 `la-implementer` |
| 實作與設計稿不符 | 退回 `la-implementer` |
| 設計稿本身有問題 | 退回 `la-design`      |
| 判斷不清楚       | 問使用者              |

---

## 回呼訊號細則

- 缺少 `artifact` 或 `next-hint` → 視為 `fail`，要求重新輸出，最多重試一次。
- 不在限定語彙內的 `next-hint` → 視同 `ask-user`，記錄異常值並說明。
- dola 在以下情況覆蓋 `next-hint`：(1) 建議的 agent 已處於 fail；(2) 使用者明確要求不同路徑；(3) `ask-user` 但答案已在 context 中。

---

## Handoff Payload 格式

dola 派發任務時 SHALL 使用結構化 payload：

```
task: <任務類型>
target: <目標路徑、URL 或組件名稱>
mode: <執行模式>
scope: small | medium | large（選填，預設 medium）
constraints: [<限制清單>]（選填）
skip: [<跳過的步驟>]（選填）
context: <補充說明>（選填）
```

### `target` 必填條件

- `target` 必填：`la-design`、`la-planning`、`la-implementer`、`la-quality`，以及走 `html-generator` 路由的 `HTML - Generate` / `HTML - Batch Generate` 樣板（見 [dola/HANDOFF-TEMPLATES.md](./dola/HANDOFF-TEMPLATES.md)）。這些 agent 用 `target` 指定目標路徑、URL 或組件名稱。
- `target` 不適用（非「選填被省略」，而是該 agent 的輸入契約根本沒有這個欄位）：`demo-html-generator`、`project-html-extender`。兩者的輸入契約改以 `requirement`（string，必填）描述需求，不使用 `target`。已查證：`demo-html-generator.agent.md`「輸入契約」一節、`project-html-extender.agent.md`「輸入契約」一節均無 `target` 欄位。
- 已知例外（標案快路徑）：`dola/HANDOFF-TEMPLATES.md` 的「HTML - Tender Demo」樣板由 `dola` 直接呼叫 `demo-html-generator`（跳過 `html-generator`），樣板本身沒有 `target` 欄位；這與 `demo-html-generator` 輸入契約本來就不使用 `target` 一致，**不是缺漏，而是該欄位對此 agent 不適用**。
- 判讀方式：`target` 是否必填，取決於接收 agent 的輸入契約是否定義了 `target` 欄位，而非「這裡的通用 payload 格式對所有 agent 一體適用」。

### 各 Agent 合法值

| Agent | task 合法值 | mode 合法值 | mode 預設 | 備註 |
| --- | --- | --- | --- | --- |
| `la-design` | `review`、`plan`、`extend` | `pass1`、`pass2`、`full` | `full` | |
| `demo-html-generator` | `implement`、`batch`、`screenshot` | `draft`、`page`、`batch`、`screenshot` | `page` | |
| `la-planning` | `decompose` | `frontend`、`cross-domain` | `frontend` | |
| `la-implementer` | `implement`、`fix`、`a11y-fix` | `component`、`page`、`batch` | `component` | |
| `la-quality` | `review`、`a11y-scan` | `fast-gate`、`code`、`design-match`、`full` | `code` | |
| `project-html-extender` | `implement`、`batch` | `draft`、`page`、`batch`（optional） | 該 agent 檔未宣告 | 無 `target` 欄位；主要輸入為 `requirement`（string，required）與 `artifacts`（object，optional）。依據 `project-html-extender.agent.md` 「輸入契約」一節。 |
| `html-generator` | 該 agent 檔未宣告（純路由，不產出內容） | 該 agent 檔未宣告 | 不適用 | 路由依表外欄位 `htmlMode`（通用格式之外的例外，不屬於 `task`/`target`/`mode`）：`htmlMode: demo-html` → `demo-html-generator`；`htmlMode: project-extension-html` → `project-html-extender`；未提供 `htmlMode` 時依路由判斷表判斷。收到 payload 原封不動轉傳，不修改欄位。依據 `html-generator.agent.md`。 |
| `fork-verifier` | 不適用本表通用 payload 格式 | 不適用本表通用 payload 格式 | 不適用 | 使用獨立 schema：`change-id`（string，required）、`artifact`（string，required），不套用本表的 `task`/`target`/`mode` 通用格式。依據 `fork-verifier.agent.md` 「輸入契約」一節。 |
| `dola-lite` | 不適用 | 不適用 | 不適用 | Layer 0，為派發方而非接收方；產出 Design Triage Packet 交給 `dola` 判斷正式路由，不接收本表格式的 handoff payload。 |
| `dola` | 不適用 | 不適用 | 不適用 | Layer 0，為派發方而非接收方；本表描述的是 `dola` 派發給 Layer 1 agent 的格式，`dola` 本身不是接收端。 |
| `primevue-assistant` | 不接收 dola handoff payload | 不接收 dola handoff payload | 不適用 | 依 `primevue-assistant.agent.md`：「獨立運作，不屬於 dola 工作流，直接由使用者呼叫」；自有輸入契約 `request`（string，required）、`taskType`（`lookup`\|`build`\|`review`\|`debt`，optional），非本表格式。 |

---

## Agent 引用 Skill 的標準格式

此規則吸收自已廢止的 `_core/SKILL-INVOCATION.md`（原位於 skills 目錄的支援文件）；skill 撰寫標準本身定義於 `.github/skills/SKILL-FORMAT.md`。

每當 agent 在執行流程中需要引用 skill，正文 SHALL 使用以下三欄格式宣告：

```
**Skill:** `.github/skills/<path>/SKILL.md`
**啟用條件:** <描述何時啟用此 skill，例如：「實作完成、歸檔前」>
**輸出承諾:** <描述此 skill 執行後產生的結果，例如：「Allow / Block / Defer 決策報告」>
```

此格式可出現在 agent 正文的任一相關步驟段落中，且：
- **不得**與行內 Markdown 連結（`[text](path)`）並存於同一 agent
- 行內連結形式的 skill 引用 SHALL 被替換為此三欄格式

---

## 違規路徑

| 違規路徑                         | 問題                        |
| -------------------------------- | --------------------------- |
| 任何 Layer 1 → 任何 Layer 1      | 必須透過 dola；唯一例外見下 |
| `la-quality` → `la-implementer`  | 跳過 dola 直接退回          |
| `la-design` → `la-implementer`   | 跳過 dola 直接進入實作      |
| `la-planning` → `la-implementer` | 未獲 dola 授權              |

**唯一例外**：`la-implementer → la-quality`（`a11y_mode: fix`），完成後回呼 dola。不得類推至其他流程。

---

## 四條工作流程

### 設計流程

```
dola → la-design（審查或規劃）→ dola 評估 → 進前端流程或告知使用者
```

### 前端流程

```
dola → [la-planning] → la-implementer → la-quality → dola 評估 → 完成
```

`la-planning` 觸發條件（符合任一）：影響 >3 個元件 / 缺少目標路徑、元件名稱或驗收標準 / 橫跨兩個域 / scope 為 `large`

### A11y 流程

```
dola 問使用者：模式 A（實作）or 模式 B（稽核）
  模式 A：la-implementer → la-quality（a11y 驗證）→ dola
  模式 B：la-quality（/a11y）→ dola → 報告交使用者 → 決定是否接 A
```

### 舊有專案延伸流程

```
使用者執行 /project-scan → 產出 design.md
→ la-design（規劃模式，讀 design.md）→ dola → 前端流程
```

---

## 並發請求處理

若已有進行中的 Layer 1 任務，新的使用者請求：

1. 同一工作流 → 加入佇列等候
2. 全新任務 → 中止現有流程，告知使用者後再啟動
3. 不得同時派發兩個相互依賴的 Layer 1 任務；互不相依的任務可於同輪派發，判準見 [dola/ROUTING-CONTRACT.md](./dola/ROUTING-CONTRACT.md)「並行派發與終態判定」

`dola` 在所有已派發 worker（含背景 `fork-verifier`）回報終態信號前，不得發出 `done`。僅當使用者已中止等待或切換任務，之後 `fork-verifier` 才回報問題 → 主動通知使用者，提供選項：忽略 / 啟動 fix 流程。

---

## 新增 Agent 規範

1. 確認層級（Layer 0 / 1）
2. 更新 HIERARCHY.md 的層級表格
3. 在 agent 正文第一個 `##` 段落寫入「## 層級位置」自我宣告
4. 確認 handoff 目標符合合法路徑（Layer 1 只能 handoff 給 dola）

---

## 進階多代理人協作

對於無法用單一 Layer 1 agent 解決，需要複雜分工、多方辯論或跨網域審查的任務，應依循 [MULTI-AGENT-MODE.md](./MULTI-AGENT-MODE.md) 定義的流程與 `.coord/` 檔案交接合約。
