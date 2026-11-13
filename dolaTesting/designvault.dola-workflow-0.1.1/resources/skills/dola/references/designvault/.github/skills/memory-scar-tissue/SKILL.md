---
name: memory-scar-tissue
description: 將團隊已付出代價的錯誤、返工、誤判或規則漂移整理成可被 AI 觸發的 scar memory。當重複錯誤、昂貴返工或重要團隊教訓應被整理成可重用記憶時使用。
caller: dola
license: MIT
metadata:
  author: design-team
  version: "1.0"
---

# memory-scar-tissue

將團隊真實踩過的坑整理成 scar tissue，補強 `memory/cold/scars/`。

## 何時用

- 同類錯誤重複發生
- 某次設計、前端或規格決策造成明顯返工
- AI 曾錯誤推論、亂改檔或忽略團隊規範
- 想把主管或 reviewer 的重要提醒變成可觸發記憶

## 輸入契約

- `incident`: 發生了什麼
- `scope`: 影響範圍
- `cost`: 造成的返工、風險或溝通成本
- `evidence`: PR、截圖、文件、對話摘要或 artifact

## 輸出契約

新增或更新 `memory/cold/scars/<slug>.md`，格式包含：

- Scope
- Fact
- Wrong Assumption
- Cost
- Evidence
- Trigger Signals
- Non-negotiable Rule
- Allowed Exceptions
- What To Check Next Time

## 驗收條件

- 0/1：是否是真實發生且值得長期記錄的代價
- 0/1：是否寫成可觸發條件，而不是情緒紀錄
- 0/1：是否有下次檢查規則
- 0/1：是否同步更新 `memory/MEMORY.md`
