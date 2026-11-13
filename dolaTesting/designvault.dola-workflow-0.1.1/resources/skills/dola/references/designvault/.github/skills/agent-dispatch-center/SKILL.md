---
name: agent-dispatch-center
description: 設計審查多視角調度中心 — 提供關鍵詞到審查視角的映射，供 la-design 執行全面設計審查時調度多個視角。
caller: la-design
---

## 觸發時機

- 設計問題需多視角審查並彙整報告
- 關鍵詞命中多個審查視角需分流

## 輸入契約

- `query`: string，required；設計問題描述或審查要求
- `artifacts`: object，optional；設計稿、截圖、前文審查結果

## 輸出契約

- 單一 tag：對應視角的審查結果
- 多個 tag：整合審查報告（需先確認深度）
- 0 個 tag：補問後再進入審查

## 執行步驟

1. 讀取 routing-table.md 做 tag 比對
2. 依 tag 數量選擇精準 / 複合 / 提問路徑
3. 依優先度執行視角 3 → 1/2/5 → 6/7/8
4. 彙整成統一報告交回 `la-design`

## 驗收條件

- 0/1：是否依 tag 數量選擇正確路徑
- 0/1：多 tag 時是否確認深度後再執行
- 0/1：報告是否彙整所有執行視角結果

## 守則

- 不自行 handoff 給工作流代理，本 Skill 僅做審查分析
- 不執行 `/opsx:apply` 或寫任何程式碼
- 不清楚時停下提問，不猜測後執行

## 詳細說明

- 架構、觸發語句、完整視角表、提問與報告範本見 SKILL-DETAIL.md
