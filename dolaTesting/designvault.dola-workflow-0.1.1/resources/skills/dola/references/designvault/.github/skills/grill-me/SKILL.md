---
name: grill-me
description: 對一個計畫、決策或想法跑一場深度訪談（grilling），把它磨到雙方有共識再動手。使用者主動呼叫的入口，不由模型自行觸發。移植自 mattpocock/skills。
dependencies: grilling
license: MIT
---

# grill-me

`grilling` 訪談技術的使用者手動入口，只負責把主題交給 `grilling`，不重複實作訪談邏輯。

## 何時用

- 使用者輸入「grill me」「grill-me」「幫我 grill 一下這個計畫」等觸發詞
- 使用者想在動手前，先把一個計畫或決策逐題訪談收斂

## 輸入契約

- `topic`：要拿來 grill 的計畫、決策或想法；未指定時用當前對話正在討論的計畫，optional

## 輸出契約

- 格式：同 `grilling`
- 必要內容：收斂後的 `shared_understanding`
- 降級行為：`topic` 完全無法從上下文推斷時，先向使用者確認要 grill 的對象，再進入訪談

## 執行步驟

1. 確認要 grill 的 `topic`
2. 依 `grilling` 的規則執行深度訪談：一次一題、等回答再問下一題、事實自己查、決策才問使用者
3. 訪談收斂後，把 `shared_understanding` 複述給使用者確認
4. 使用者確認前不動手實作

## 驗收條件

- 0/1：是否只在使用者主動呼叫時才執行（未被模型自行觸發）
- 0/1：是否遵守 `grilling` 的一次一題規則
- 0/1：使用者確認共識前是否沒有動手實作
