# 多代理人協作模式 (Multi-Agent Mode)

此指南描述了如何在當前的 AI 工具箱中建立一個可攜帶的多代理人協作模式（對應 `/collab` 指令）。
目標是適才適用：用最適合的 AI 模型處理對應工作，並讓主代理人（Driver）專注於路由、任務交接、整合與驗證，避免高階模型讀取不必要上下文造成 Token 浪費。

## 核心原則

1. **主代理人是驅動者（Driver）**，而不是預設的基層工作者。
2. **工作者接收精簡的交接封包**，而不是完整的對話紀錄。
3. **每一個工作者的產出必須包含證據**、遺漏項目以及修改的檔案（artifacts）。
4. 低成本模型優先負責草稿與摘要。
5. 高階模型只用於能力差距、高風險推理與審核關卡，不得預設讀完整上下文。
6. 最終答案由驅動者編譯，不直接貼上工作者的原始產出。
7. 狀態保留在檔案中，以便其他代理人可以恢復進度，無須重播對話。

`/collab` 是由 `dola` 啟動的進階協調模式，不視為 Layer 1 agent 之間的直接 handoff；所有 worker 交接必須透過 Driver 與 `.coord/` 完成。

## 多模型協作架構 (Codex + Claude + Gemini)

本專案的多代理人模式建立在 **Codex**、**Claude** 與 **Gemini** 的互相協作之上。驅動者（Driver）會依據任務性質與各模型的強項來精準派發任務：

- **Claude (Claude Code)**: 擅長設計評析、文案撰寫、流程梳理、無障礙檢查 (A11y) 與設計系統文件維護。適合擔任 `la-design`、`la-planning` 與高風險的推理關卡 (Reasoning gate)。
- **Codex (GitHub Copilot)**: 擅長具體實作、快速改寫程式碼、元件編寫與 IDE 深度整合。專注於擔任 `la-implementer` (Code worker)。
- **Gemini (Antigravity)**: 擅長多代理人任務調度 (Orchestration)、長期記憶上下文管理、網頁研究、多模態視覺比對。適合擔任 `dola` (主驅動者) 或廣泛探索的研究工作者 (Research worker)。

### 自動偵測與替代方案 (Fallback Policy)

驅動者在產出 Mission Brief 前，**必須透過系統指令主動偵測**（如 `claude --version`、`gh copilot --version` 或檢查環境變數）確認模型是否可用。若首選模型未安裝或無授權，必須啟動降級替代機制：

1. **缺少 Claude Code**：由 **Gemini** 接管邏輯規劃、設計審查任務。
2. **缺少 Codex / Copilot**：由 **Gemini** 或 **Claude Code** 接手程式碼實作。
   啟動替代方案時，Mission Brief 的 `ai_model` 欄位必須明確標示，例如 `Gemini (Fallback)`。

## 角色對應（結合既有 Agent 與模型）

| 角色                          | 責任                                    | 對應工具箱 Agent           | 推薦底層模型            | 絕對不可做的事               |
| ----------------------------- | --------------------------------------- | -------------------------- | ----------------------- | ---------------------------- |
| 驅動者 (Driver)               | 飛行前檢查、路由、核准關卡、整合        | `dola`                     | **Gemini**              | 預設執行所有工作者的任務     |
| 程式工作者 (Code worker)      | 基於 Repo 的編輯、除錯、測試、產生 diff | `la-implementer`           | **Codex**               | 純寫作或策略規劃             |
| 推理 / 規劃 (Reasoning)       | 架構、高風險判斷、最終決策、流程規劃    | `la-planning`, `la-design` | **Claude**              | 原始長文件清理               |
| 研究工作者 (Research worker)  | 網路搜尋、最新資訊、引用文獻、視覺截圖  | 具備搜尋能力的模型         | **Gemini**              | 當不需要搜尋時進行純推理     |
| QA 工作者 (QA worker)         | 測試、Lint、驗收檢查、回歸測試審查      | `la-quality`               | **Claude** / **Gemini** | 盲目相信其他工作者的自我報告 |
| 輔助工作者 (Assistant worker) | 草擬、擷取、摘要、格式化、壓縮          | 視任務選用臨時 worker      | (中低階模型皆可)        | 做出最終決策或直接寫入 Repo  |

## 工作流程類型

1. **單一代理人捷徑 (Single-Agent Shortcut)**: 任務小、具備確定性，由單一能力所有者負責。不須使用協調目錄。
2. **分工模式 (Division)**: 互不相依的子任務於同一輪平行派發、相依者依序（如：一人研究，一人掃描程式碼）；所有已派發 worker 的 summary 皆回收前，不得彙整或判定完成。
3. **審查模式 (Review)**: 涉及正確性、共用配置或生產環境行為。工作者產出結果，審查者（如 `la-quality`）檢查漏洞，驅動者（`dola`）決定接受哪些發現。
4. **辯論模式 (Debate)**: 專案需要在競爭方法之間做決策時使用。雙方提供證據和權衡，驅動者做出最終決定。**最多 2 輪意見交換**（呼應 [REVISION-FUSE.md](./dola/REVISION-FUSE.md) 的 `revision_count >= 2` 熔斷門檻）；達到上限仍無共識時，驅動者必須停止派工，改為 ask-user 交由使用者裁決，不得再派第 3 輪。

## 任務層級 (Tier Model)

- **S**: 機械性修改、格式化、簡單查詢、單檔修改 (低成本，預設)
- **M**: 正常範圍的實作、常規除錯、標準文件 (中成本)
- **L**: 跨模組工作、不明確的 Bug、涉及架構的修改 (高成本，需 `dola` 評估)
- **XL**: 安全性、遷移、不可逆的決策、高風險審查 (最高成本，需人類確認)

## 協調目錄原則

`.coord/` 是 `/collab` 的暫存黑板，用於保存 routing、handoff、summary 與中間 artifacts。它不進 git；完成後只保留必要摘要，其餘歸檔或清理。具體檔名與清理規則見 [collab/SKILL-DETAIL.md](../skills/collab/SKILL-DETAIL.md)。

## 任務簡報與成本預估 (Mission Brief)

在正式啟動多代理人任務前（特別是 Tier M 以上、使用高成本雲端模型、涉及檔案修改時），驅動者**必須**先向使用者提交任務簡報並取得核准。

Mission Brief 必須說明為何需要該 worker 與模型；若低階或中階模型可完成，不得升級到高階模型。

最低限度的簡報格式：

```yaml
task: "單一句子說明整體任務"
workflow: division | review | debate
cost_bucket: low | medium | high
workers:
  - id: W1
    role: code | research | reasoning | qa
    ai_model: "Gemini | Claude | GitHub Copilot"
    tier: S | M | L | XL
    task: "指派給工作者的具體任務"
    fallback: ["替代模型"]  # 選填；核准簡報即同時核准此替代清單，成本不得高於原模型
approval_required: true
```

核准後的變更依 [collab/SKILL-DETAIL.md](../skills/collab/SKILL-DETAIL.md)「重新確認觸發器」區分兩類；未被列入「可自動降級並記錄」的變更一律立刻停止並重新提交新的任務簡報。

## 交接合約原則

工作者接收精簡交接文件，不包含完整對話紀錄。交接包只放任務、驗收條件、允許檔案範圍與必要上下文。具體格式見 [collab/SKILL-DETAIL.md](../skills/collab/SKILL-DETAIL.md)。

## 工作者摘要原則

工作者返回結構化證據，而不是冗長敘述。摘要必須列出結果、來源、產物、修改檔案與缺口。具體格式見 [collab/SKILL-DETAIL.md](../skills/collab/SKILL-DETAIL.md)。

## 驗收關卡 (Acceptance Gates)

- **程式任務 (`la-implementer`)**: 檢查實際 diff、確認修改檔案在核准範圍內、執行測試與 Lint，不要盲目信任工作者的報告。
- **研究任務**: 驗證引用的來源，記錄來源 URL。
- **規劃任務 (`la-planning`)**: 檢查產出是否符合目標受眾與驗收標準。
