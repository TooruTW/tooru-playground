---
name: sa-openspec-mapper
description: 將 SA 提供的互動式 HTML 原型、需求資料夾或既有系統證據，整理成 OpenSpec 可用的 capability map、requirements/scenarios、change 草稿與跨來源規格漂移報告。適用於 SA HTML/Prototype 要轉 OpenSpec、Frontend Mock 要與 Backend/OpenAPI 對規格、找出 SA/Mock/API/實作衝突等情境；不適用於已完成程式碼回填規格（見 openspec-backfill）或既有實作反查缺口（見 openspec-gap-audit）。
caller: dola
license: MIT
metadata:
  author: design-team
  version: "1.0"
---

# sa-openspec-mapper

把 SA 原型視為需求證據、不是現行系統真相，抽取行為證據後產出 capability map、change 草稿與跨來源 drift 報告。移植自社群套件，核心方法論（雙軸判定、五種 drift 分類）保留，改寫為 DesignVault 兩層契約。

## 何時用

- SA 產出互動原型，需要轉成 OpenSpec capability/change 草稿
- Frontend Mock 已先開工、Backend/OpenAPI 尚未完成，需比對 SA 意圖與現況實作是否一致
- 既有 `openspec/changes/` 要判斷是否有足夠證據 archive；或舊系統要補第一版真實規格

## 輸入契約

- `sa_source`：`string`，必填；SA HTML 原型資料夾或單一 HTML 路徑
- `mode`：`map`（預設）／`draft-change`／`cross-check`／`archive-readiness`／`bootstrap`
- `compare_sources`：`string[]`，選填；`cross-check` 時列出 Frontend Mock／OpenAPI／Backend 路徑
- `change_name`：`string`，選填；`draft-change` 用，須在 `openspec/changes/` 內唯一

## 輸出契約

- `capability_map`：capability、actor、核心行為、狀態轉換、SA 證據、目前實作證據，並標 `CONFIRMED`／`INFERRED`／`UNKNOWN`／`CONFLICT`
- `drift_report`：`cross-check` 時輸出，分類為 `SPEC_DRIFT`／`INTENT_GAP`／`CONTRACT_GAP`／`IMPLEMENTATION_DRIFT`／`UNKNOWN`
- `change_draft`：`draft-change` 時，`openspec/changes/<name>/` 下 proposal.md＋specs/<capability>/spec.md＋tasks.md 草稿內容
- 降級行為：只有 SA HTML、無可執行環境時仍完成 Map，但「目前系統真實行為」一律標未驗證；來源矛盾時標 `CONFLICT`，不自行選邊

## 執行步驟

1. 建立輸入清單：SA 資料夾、Frontend Mock、既有 frontend/backend 實作、OpenAPI、既有 `openspec/specs`／`changes`，記錄路徑、類型、可驗證性
2. 掃描 SA HTML 靜態 inventory，標示是否已動態驗證關鍵互動
3. 抽取 Actor/Goal/Action/Data/State/Transition/Rule/Outcome/Unknown 證據，逐條連回來源
4. 依證據分群 capability（禁止照檔名／頁面／frontend-backend 直接切），依 `mode` 產出對應輸出
5. `cross-check` 時對狀態、欄位、成功/錯誤情境、權限、contract 做四方比對並分類 drift
6. 只有在使用者明確要求且證據足夠時才寫入 `openspec/changes/`；不得手改 `openspec/specs/` 當捷徑

## 驗收條件

- 0/1：capability 分群是否避免把 `frontend`／`backend`／`api`／畫面名稱直接當 capability
- 0/1：輸出是否清楚區分 `CONFIRMED`／`INFERRED`／`UNKNOWN`／`CONFLICT`，未把推論寫成已確認業務規則
- 0/1：`openspec/specs/` 是否只在使用者明確要求且 archive 條件成立時被觸碰，其餘情況維持唯讀

## 詳細說明

- 完整 Workflow decision tree、雙軸判定（intended vs current behavior）、五種 drift 分類細節、Archive readiness 條件、Bootstrap 流程、寫入安全規則與回報格式範本：SKILL-DETAIL.md
