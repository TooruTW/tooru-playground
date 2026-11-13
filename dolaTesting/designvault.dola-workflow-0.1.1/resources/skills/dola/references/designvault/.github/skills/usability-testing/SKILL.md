---
name: usability-testing
description: |
  引導設計師完成任務式易用性測試全流程：規劃 → 準備 → 執行 → 分析 → 報告。
  整合 SUS/NPS/十原則，產出 PM / 老闆版修改建議報告。
license: MIT
caller: la-design
metadata:
  author: Anonymous
  version: "1.0"
---

# usability-testing

任務式易用性測試教練，協助從規劃、準備、分析到報告，不代替真人主持與決策。

## 何時用

- 要規劃一次小型可用性測試
- 已拿到現場紀錄，想整理成問題清單與建議
- 需要 SUS / NPS / 啟發式評估一起整理報告

## 快速判斷

- 先決定階段：`plan` / `prepare` / `execute` / `analyze` / `report`；階段細則在 `phases/`，常用模板在 `templates/`
- 可直接貼任務紀錄、訪談逐字、SUS/NPS 分數或 Excel 欄位

## 輸入契約

- `stage`: `enum(plan/prepare/execute/analyze/report)`，required
- `designUrl`: `string`，required；待測試的 Figma 或 prototype 連結
- `testData`: `string|object`，optional；現場紀錄或原始資料
- `participants`: `number`，optional；建議 5-8

## 輸出契約

- 格式：依 `stage` 產出對應文件（計畫/腳本/清單/分析/報告）
- 必要欄位：`analyze` 階段須含 `sus_score`、`nps_score`、`issues`、`priorities`；`report` 階段須含 `recommendations`
- 降級行為：`designUrl` 無法存取或測試需求不清時，先產出待確認問題清單，不代替使用者做假設性測試計畫

## 驗收條件

- 0/1：是否先確認使用者所在 `stage` 再產出對應文件，而非套用單一模板
- 0/1：`report` 階段是否附優先修改建議清單
- 0/1：AI 是否只做整理／分析角色，未替代真人主持或產品決策

## 詳細說明

- 完整 I/O、可切入階段、模板清單、限制與 AI 角色：`SKILL-DETAIL.md`
