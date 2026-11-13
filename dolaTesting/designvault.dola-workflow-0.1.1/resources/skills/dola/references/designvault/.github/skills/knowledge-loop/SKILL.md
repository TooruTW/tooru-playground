---
name: knowledge-loop
description: 開放式知識迴圈（KAL）：不預設停止條件，查不到就更換關鍵字持續搜尋，逐輪迭代直到每個決策都有 Fact 或 Assumption citation 才收斂產出。在提案、設計或規格需要完整研究依據時使用；不適用於只做一輪、有界的查找。
caller: la-design
---

# knowledge-loop

## 觸發時機

- 產出 proposal / design / specs 前，需要 codebase 事實根據
- 審查前想蒐集既有 pattern 比對
- 呼叫方明確要求「不要搜尋，直接規劃」時 SHALL 跳過本流程

## 輸入契約

- keywords: string[]，required，需求相關關鍵字或功能描述
- searchTools: enum(semantic_search / grep_search / read_file)，optional，限制可用搜尋手段

## 輸出契約

- 格式：Fact / Assumption 分類表（欄位：類型、描述、Source）
- 必要欄位：每筆 Fact SHALL 附 Source（檔案路徑 + 行號）；每筆 Assumption SHALL 標示待確認
- 降級行為：codebase 無類似實作時，全部標記為 Assumption，並告知呼叫方「codebase 無類似實作，以下設計為假設，請確認」

## 執行步驟

1. Search：依關鍵字蒐集 codebase 相關程式碼、模組、命名慣例
2. Distill：將結果分類為 Fact（附 source）或 Assumption（待確認）
3. Verify：自問關鍵決策是否都有 Fact 支撐、Assumption 風險是否可接受
4. 知識不足時針對具體缺口回到 Search，不重複已知部分
5. 知識充足後產出 artifact，每個決策附 citation 或標記 Assumption

## 驗收條件

- 0/1：每個 Fact 是否都附帶 source citation
- 0/1：Assumption 是否與 Fact 明確分類，未混淆
- 0/1：知識不足時是否回到 Search，而非帶著缺口直接產出

## 詳細說明

- 完整三步驟展開、Artifact 產出規則與反模式：SKILL-DETAIL.md
