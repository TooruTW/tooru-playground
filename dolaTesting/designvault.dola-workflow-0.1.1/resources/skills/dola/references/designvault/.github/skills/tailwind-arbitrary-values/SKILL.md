---
name: tailwind-arbitrary-values
description: |
  Tailwind arbitrary values（如 p-[16px]、w-[350px]）的生成時紀律與事後稽核。
  四類分類判斷每個值該替換、建 token、保留或人工確認；只改可證明 computed
  value 相同者，不以消滅所有 px 為目標。產出未使用 Tailwind 時不適用。
metadata:
  version: "1.0"
---

## 觸發時機

1. 產出 Tailwind 切板前，判斷某尺寸該寫 utility 還是 arbitrary value
2. 交付 Tailwind 產出前，執行下方「交付自檢」
3. 接手既有 Tailwind 專案，盤點 arbitrary values 現況
4. 使用者要求整理某專案的 arbitrary values

## 輸入契約

- `mode`: `enum(PHASE_1_AUDIT / PHASE_2_SAFE_FIX / FULL_SAFE_EXECUTION)`，optional，預設 `PHASE_1_AUDIT`
- `target`: `string`，稽核模式必填；被稽核專案根目錄
- 生成時只需目前產出內容，無其他必填欄位

## 輸出契約

- 稽核：`<target>/TAILWIND_ARBITRARY_VALUES_AUDIT.md`，含四類統計與逐項判斷依據
- 生成時：交付自檢結果，沿用既有回呼欄位承載，payload 附各類數量與 token 候選
- 降級行為：讀不到專案 Tailwind 設定時不得判任何項目為 A 類，標示「設定來源不可讀，A 類判斷未執行」；未完成視覺驗證時標示「未完成視覺驗證」，不得宣稱畫面一致

## 執行步驟

1. 確認前置：專案規範、package manager、Tailwind 設定來源、既有 token、測試工具、Git working tree
2. 掃描 arbitrary values，逐項記錄檔案、行號、原始 class 與 variant
3. 依 SKILL-DETAIL.md 四類分類逐項判斷，附判斷依據
4. `PHASE_1_AUDIT` 產出報告即止；Phase 2 只改 A 類，分批進行、每批獨立驗證
5. 依專案實際腳本執行 lint / typecheck / test / build 與可用的視覺驗證

## 交付自檢

每項皆須為是，否則回報需修訂並列出未過項目：每個 arbitrary value 已歸類且附依據；無 A 類殘留；B 類只列 token 候選未自行新增；未以版本號假設代替設定機制判讀。

## 驗收條件

- 0/1：每個命中項目是否都有分類代號 **與** 判斷依據
- 0/1：是否未將 computed value 不同的項目判為 A 類
- 0/1：報告或回覆是否標示實際執行模式
- 0/1：無法驗證項目是否已誠實列出，而非略過不提

> 四類分類定義、掃描 pattern、報告範本、驗證流程、hook 範本見 SKILL-DETAIL.md
