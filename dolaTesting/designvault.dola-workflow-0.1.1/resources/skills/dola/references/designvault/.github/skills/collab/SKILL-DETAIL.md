---
name: collab-detail
description: 多代理人協作工作流的完整 bootstrap、fallback、worker 選擇與協調目錄規則。
caller: dola
metadata:
  version: "1.0"
---

# Collab Skill Detail

## 定位

`/collab` 的本質是適才適用與上下文節流：把任務拆給最適合的 AI 模型，並用精簡 handoff 限制上下文範圍，避免高階模型讀取不必要資料造成 Token 浪費。

## Bootstrap 層

```text
Driver（bootstrap）
  → 建立 .coord/（若不存在）
  → Step 0：偵測 CLI → 確認 claude, gh copilot 是否存活
  → Step 1：拆解任務 → 產出 routing.json
  → 依信心度與 Tier 輸出 Mission Brief，等待使用者確認
  → 確認後：產 .coord/handoff-{agent}-{NNN}.md
  → 互不相依的 worker 同一輪平行派發、相依者依序；全部 summary-* 回收（done、partial、failed 皆算）前不得合成、不得判定完成
```

「互不相依」的判準見 `.github/agents/dola/ROUTING-CONTRACT.md`「並行派發與終態判定」，本檔不複寫。

## 自動偵測與降級

在執行前，系統會主動透過指令 (`claude --version`, `gh copilot --version`) 確認 CLI 可用性。

- 缺少 Claude：由 Gemini 接管邏輯規劃、設計審查與 `soul-setting`。
- 缺少 Codex：由 Gemini 或 Claude 接管實作與改檔任務。
- 發生降級時，Mission Brief 必須明確標示 `(Fallback: Gemini)`。
- Mission Brief 的 worker 可選填 `fallback` 預先列出替代模型；核准後執行中才發生的降級，依下方「重新確認觸發器」處理。

## Worker 選擇規則

雲端三路分工，按特色固定，不混用：

1. Gemini：外部網路搜尋、最新資訊搜集、資料探勘、視覺圖片解析。
2. Claude：推理、架構、`soul-setting`、高風險決策守門、設計評析、A11y 審查。
3. Codex / GitHub Copilot：撰寫程式碼、修改檔案、Debug、測試案例實作。

低階或中階模型可完成的工作，不升級高階模型；高階模型只用於能力差距、高風險推理、審核與最終 gate。

## Soul-Setting 鐵則

長文整理、架構規劃或分析報告禁止直接將大量資料塞給 Claude 寫成最終報告。必須先執行 `soul-setting` 子任務：

- 定義內容的核心立場：讀者會繼續誤解什麼？對手觀點是什麼？
- 必須看得出反方、代價或取捨，不能只有安全牌平衡敘述。
- 開場直接給出立場與判斷，用具體主張取代「這個主題很重要」「幫助讀者更了解」「深入探討」這類空泛的價值宣告。

## Routing Cheat Sheet

| 案例 | 任務類型 | 建議流程 |
|---|---|---|
| 1 | AI 對 UI/UX 研究報告 | `Gemini research` → `Claude soul-setting` → `Gemini draft` → `Claude gate` |
| 2 | Bug / Incident Root Cause | `Codex investigate` → `Claude soul-setting` → `Codex implement` |
| 3 | 多來源競品分析 | `Gemini research` → `Claude soul-setting` → `Gemini synthesis` → `Claude review` |
| 4 | 設計 spec / 提案文件 | `Claude soul-setting` → `Gemini draft` → `Claude gate` |
| 5 | 高風險架構重構 | `Claude plan` → `Codex implement` → `Claude final gate` |

## 重新確認觸發器

核准後的變更分兩類。預設為停：未被明列在「可自動降級並記錄」的變更，一律屬於「必須停下重出 Mission Brief」。

**必須停下重出 Mission Brief**（即使原本已取得同意），任一成立即是：

- 任務範圍 Tier 被判定需要升級。
- `cost_bucket` 升高。
- 新增 worker，或修改範圍擴大。
- 任一子任務的 `ai_model` 或 `route` 改變，且替代模型不在該 worker 預先核准的 `fallback` 內。
- 該 worker 的主要模型與 `fallback` 清單內的模型皆不可用。

**可自動降級並記錄**，須同時符合：

- CLI 或模型於執行中突然不可用。
- 替代模型在該 worker 的 `fallback` 內（核准 Mission Brief 即同時核准該清單）。
- `cost_bucket` 不升高，Tier 與修改範圍不變。

符合時改用替代模型續跑，並在 `.coord/routing.json` 與最終摘要標 `(Fallback: <model>)`，不重新要求核准。核准本身（`approval_required: true`）不因此放寬。

## 協調目錄結構

```text
.coord/
  routing.json             # 路由與決策
  plan.yml                 # 任務計畫
  handoff-{agent}-{NNN}.md # 給各 AI 的指令
  summary-{agent}-{NNN}.md # 各 AI 回傳的摘要
  artifacts/               # 中間產物
  archive/                 # 完成後歸檔
```

`.coord/` 是協作暫存黑板，不進 git。完成任務後：

- `routing.json`、`plan.yml`、`session_primer.yml` 移入 `.coord/archive/<YYYYMMDD-HHMM>/`。
- `handoff-*` 與 `summary-*` 一併歸檔。
- `artifacts/` 只保留仍被最終交付引用的檔案，其餘刪除或歸檔。
- 不得把敏感資料、完整對話紀錄或未壓縮的大型上下文放入 `.coord/`。

## Handoff Contract

```yaml
task: "單一句子說明任務，不包含背景故事"
effort: low | medium | high
criteria:
  - "可驗證條件 1"
files:
  - "檔案相對或絕對路徑"
context:
  - "必要上下文摘要，不貼完整對話"
```

## Worker Summary Contract

```yaml
status: done | partial | failed
result:
  - item: "已完成的事實"
    source: "path-or-url"
artifacts:
  - "path/to/artifact"
files_touched:
  - "path/to/file"
gaps:
  - "未完成或具風險的項目"
```

### Driver 回收判定

- 每一份已派發的 `handoff-*` 都必須有對應的 `summary-*`（`status` 為 `done`、`partial`、`failed` 任一皆算回收），Driver 才可彙整或判定完成。
- 仍有 summary 未回收時，Driver 繼續等待，或明示取消該 worker 並記錄原因；不得在 worker 去向不明時收尾。
- 彙整時把 `partial`、`failed` 的 `gaps` 納入最終答案，不省略。
