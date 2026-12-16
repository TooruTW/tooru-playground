---
name: test-strategy
description: 定義 DesignVault 與實作任務的務實測試策略。使用者詢問單元測試、覆蓋率、驗證器、回歸檢查，或是否需要 100% 覆蓋率時使用。
license: MIT
compatibility: Works with code, validators, generated artifacts, prompts, and documentation workflows.
caller: la-quality, la-implementer
metadata:
  author: Anonymous
  version: "0.1"
---

# test-strategy

測試策略入口。重點是提高關鍵邏輯可靠度，不以 100% coverage 當成唯一品質標準。

## 何時用

- 使用者要求單元測試、coverage、測試策略、回歸測試或審查 PR 是否需要補測試
- 修改 validator、script、核心邏輯、資料轉換、權限判斷，或判斷 generated artifacts / prompt / 規格文件該用哪種驗證方式

## 快速判斷

- 核心商業邏輯：高覆蓋，接近 100%
- 權限 / 驗證 / 狀態轉換：必測
- Validator / script：成功、失敗、邊界必測
- UI 樣式 / 純排版：不強制單元測試
- Prompt / 文件 / generated spec：結構檢查或 checklist

## 輸入契約

- `targetType`: `enum(core-logic/permission-validation/validator-script/ui-style/doc-prompt-spec)`，required；待測試對象類型
- `changeDescription`: `string`，optional；異動說明，供判斷風險等級
- `currentCoverage`: `number`，optional；目前覆蓋率（%），用於例外說明

## 輸出契約

- 格式：對應 `targetType` 的測試要求判斷，未達覆蓋目標時附 Coverage Notes
- 必要欄位：Coverage Notes 須含 `Current coverage`、`Target coverage`、`Not covered`、`Reason`、`Risk`、`Follow-up`
- 降級行為：`targetType` 無法歸類時，預設視為核心邏輯處理（高覆蓋要求），不因不確定而略過測試

## 驗收條件

- 0/1：是否依 `targetType` 對應快速判斷表的測試要求，而非套用單一標準
- 0/1：是否拒絕「100% coverage 才算過」，改用風險導向判斷
- 0/1：coverage 未達標時是否附完整 Coverage Notes 而非空泛帶過

## 詳細說明

- 測試分層、AI 指令模板、coverage 例外說明與 review checklist：`SKILL-DETAIL.md`
