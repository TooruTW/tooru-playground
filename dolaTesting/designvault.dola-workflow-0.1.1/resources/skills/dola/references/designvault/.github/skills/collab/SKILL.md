---
name: collab
description: 多代理人協作工作流。核心是適才適用與上下文節流；worker 依任務類型選擇 Claude / Codex / Gemini，避免高階模型讀取不必要上下文；支援 division / review / debate、Mission Brief 確認、Tier 可見、.coord/ 持久化黑板、CLI 偵測與 fallback 鏈。
complexity: high
agent-bound: true
---

# collab

多代理人協作入口。Driver 負責 bootstrap、合成與最終調度；worker 只接收精簡 Handoff Contract，不接收完整 context。原則是適才適用，避免高階模型消耗不必要 Token。

`/collab` 是由 `dola` 啟動的進階協調模式，不視為 Layer 1 agent 之間的直接 handoff；所有 worker 交接必須透過 Driver 與 `.coord/` 完成。

## 何時用

- 任務需要多模型分工、審查或辯論
- 涉及研究、設計判斷、程式實作與 QA 的跨域任務
- 需要 `.coord/` 保存可恢復的交接狀態（首次使用時 Driver 會自動建立，不需手動預先建立）
- 需要把大量上下文切成精簡交接包，避免高階模型讀完整上下文

## 快速判斷

- workflow：`division` / `review` / `debate`
- driver：`dola` 或 Claude；worker 依任務選 Gemini、Claude、Codex
- 執行前先偵測 CLI：`claude --version`、`gh copilot --version`
- Tier 升級、模型變更或未預先核准的 fallback，必須重新提交 Mission Brief；預先核准的 fallback 可自動降級並記錄
- 低階或中階模型可完成時，不升級高階模型

## 輸入契約

- task: string，required，任務描述（用於產出 Mission Brief）
- workflow: enum(division / review / debate)，required
- driver: enum(dola / claude)，optional，預設 dola
- tier: enum(low / medium / high)，optional，未指定時由 Driver 依任務複雜度判斷

## 輸出契約

- 格式：確認後的 Mission Brief + 各 worker 依 Worker Summary Contract 產出的 `summary-{agent}-{NNN}.md`
- 必要欄位：status（done / partial / failed）、result（含 source）、files_touched、gaps
- 降級行為：CLI 偵測失敗（如 claude 或 gh copilot 不可用）時降級對應模型，並在 Mission Brief 標示 `(Fallback: Gemini)`

## 詳細說明

- 完整 bootstrap、fallback、worker 選擇、soul-setting、routing cheat sheet 與 `.coord/` 結構：`SKILL-DETAIL.md`

## 驗收條件

- 0/1：是否先產出 Mission Brief 並取得確認
- 0/1：是否只用精簡 Handoff Contract 交接
- 0/1：模型或 Tier 改變時是否重新確認，且 summary 全數回收前不判定完成
