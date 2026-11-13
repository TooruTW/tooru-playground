---
name: design-system-foundations
description: 設計稿審核基準 — 提供 Design Tokens 與既有設計稿作為比對依據，用於審核新設計稿是否有缺失或不一致。觸發時機：使用者貼上設計圖片要求審核、或需要確認設計稿合規性時。
caller: la-design
---

# design-system-foundations

提供 Pass 2 審查所需的 design token 基準與既有設計稿範本，用來比對新設計稿是否偏離既有系統。

## 何時用

- 使用者貼設計圖片要求審核時
- `la-design` 做 Pass 2 視覺一致性稽查時
- 需要列出現有 tokens 與 design specs 時

## 快速判斷

- 數值基準：看 `design-system-tokens.json`
- 視覺基準：本 repo 未收錄設計稿圖檔，以使用者當次提供的設計圖或 Figma 為準
- 審核面向：色彩、字體、間距、元件、狀態、陰影、圖示、a11y 基本項
- 更新原則：只新增或修正 token，不主動刪除

## 已知限制

- 完整度約 18%（2026-05-07 建立基準時評估，之後 token 有增修需重估）
- 色彩已定義，其餘多為推斷值
- 推斷值在審核時屬建議遵循，不直接視為強制違規

## 輸入契約

- `purpose`: `enum(provide-tokens / validate-design / list-specs)`，required
- `designScans`: `string[]`，optional；設計稿圖片路徑，僅 `validate-design` 時需要

## 輸出契約

- `tokens`: `object`；Design Tokens JSON（W3C DTCG 格式）
- `specs`: `array`；既有設計稿清單與路徑
- `validation`: `object`，optional；僅 `validate-design` 時輸出，含各檢查面向的 🔴/🟡/🟢 分級結果
- 降級行為：token 為推斷值（`$status: "inferred"`）時標示「建議遵循」而非強制違規；`design-system-tokens.json` 不存在時回報缺檔，不假造基準

## 驗收條件

- 0/1：`validate-design` 輸出是否明確標示每個問題的嚴重度（🔴/🟡/🟢）
- 0/1：使用推斷值判定違規時是否標示為建議而非強制
- 0/1：更新 tokens 時是否只新增或修正，未主動刪除既有 token

## 詳細說明

- 完整檢查清單、嚴重度、token 更新規則與基準缺口：`SKILL-DETAIL.md`
