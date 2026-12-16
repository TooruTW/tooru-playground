---
name: gate-friction-review
description: 盤點 repo 現行驗證閘門，區分安全不變量與降級候選，對每個候選產出三題評估與降級建議清單交使用者裁決。當 pre-commit 步驟持續增加、某個閘門看似只是摩擦成本，或進行定期閘門審查時使用。
caller: dola
license: MIT
metadata:
  author: Anonymous
  version: "1.0"
---

# gate-friction-review

閘門重審入口。閘門只增不減時，失效的閘不會自己消失，只會變成每次 commit 都要付的純摩擦。本 skill 盤點現行閘門並產出降級建議，**不執行降級**。

## 何時用

- `.githooks/pre-commit` 步數又增加，想確認舊的閘是否還值得
- 某條檢查反覆擋下正確的變更，懷疑它已成為純摩擦
- 週期性重審（建議每季一次，或 pre-commit 步數增加時）

## 快速判斷

- 每條閘門只有兩種分類：`safety-invariant`（永不降級）或 `downgrade-candidate`
- 安全不變量初始兩條：Layer 1 互連禁令、`FACT_OWNERSHIP` 單一事實規則
- 降級三階：硬阻擋 → 預算制 → 建議式；一次只降一階
- 產出是建議清單，套用與否由使用者決定

## 輸入契約

- `scope`: `string`，optional；`all`（預設）或指定來源，如 `pre-commit`、`routing`
- `since`: `string`，optional；只重審此日期後新增的閘門（`YYYY-MM-DD`）

## 輸出契約

- 格式：兩段清單 `safety_invariants`（列出但不評估）／`downgrade_candidates`
- 必要欄位：每個候選附 `gate`、`source`（檔案:行號）、`cost`、`still_valid`、`proposal`
- 降級行為：三題有任一題答不出可觀察證據時，該候選標 `insufficient-evidence` 並保留原狀，不得以「應該不需要了」結案

## 驗收條件

- 0/1：盤點結果是否每條閘門都有分類，沒有未分類項
- 0/1：安全不變量是否被列出且未產出任何降級建議
- 0/1：每個降級建議是否附檔案路徑或行號等可觀察證據
- 0/1：本次執行是否未修改任何 hook、validator、`package.json` 或 canonical 契約檔

## 詳細說明

- 盤點來源清單、三題評估法、降級三階定義、安全不變量增修程序、輸出範本：`SKILL-DETAIL.md`
