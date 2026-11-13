---
name: openspec-gap-audit
description: 反向稽核既有程式碼實作能力與 openspec/specs/ 現有規格的落差，區分 covered/partial/missing/proposal-only/aspirational/blocked，產出可審查的 spec 變更計畫，不直接促成正式變更。當問題是「已經實作但尚未規格化什麼」時使用；不適用於檢查既有變更是否過時或可封存。
caller: dola
license: MIT
metadata:
  author: design-team
  version: "1.0"
---

# openspec-gap-audit

反向稽核入口：從程式碼現況出發，找出已實作但沒有 canonical spec 覆蓋的能力，產出可審查的落差矩陣與變更計畫。移植自 Ai-agent repo 的 `ops:openspec-gap-audit`，改為單一/指定 repo 範圍，不依賴 `architecture/repos.json` 多庫工作區假設。

## 何時用

- 想知道「程式碼已經做了什麼，但 spec 完全沒寫」
- 要為既有系統建立 OpenSpec baseline，且要求以程式碼現況為準，不憑空生成
- 要在正式 `/opsx:propose` 之前，先產出一份可審查的落差矩陣

## 輸入契約

- `scope`：`string`，選填；目標 repo 路徑，預設為目前工作 repo
- `mode`：`audit`（預設）/ `plan` / `apply` / `verify`；`include_helpers`：`boolean`，選填，預設 `false`，只在 helper 有對外可觀察契約時才涵蓋
- `change_name`：`string`，選填；`mode: apply` 用，須在目標 repo 內唯一

## 輸出契約

- `gap_report`：能力層級矩陣，含 implementation evidence、canonical spec、active delta、validation evidence、classification、next action
- `change_plan`：`mode: plan`／`apply` 時，依 capability 分組的可審查 OpenSpec 新增內容
- `verification`：跑過的指令、結果、警告、無法取得的證據
- 降級行為：`scope` 對應 repo 找不到或不可讀時標 `blocked`；openspec CLI 不可用時 `audit` 仍可靠檔案檢視完成，但不得回報為 strict validation

## 執行步驟

1. 解析 `scope` 對應 repo，記錄分支、dirty state、`openspec/` 是否存在，讀該 repo 自身 agent 指南與 `openspec/project.md`（若有）
2. 盤點最小可觀察實作面（package scripts、可執行入口、schema/validator、聚焦測試、README/交接文件），排除 `node_modules`/`dist`/generated/vendor
3. 把相關檔案分組成 capability（非逐檔案逐 helper），每組寫 implementation/boundary/validation
4. 對照 `openspec/specs/`（canonical truth）與 `openspec/changes/`（僅視為 in-progress proposal，不算現有覆蓋），標分類
5. 產出 `gap_report`；`mode: apply` 才建立 change 骨架（須 openspec CLI 可用、worktree 乾淨、經使用者核准）；`mode: verify` 執行最小必要檢查並區分既有失敗與新引入失敗

## 驗收條件

- 0/1：是否只依實作證據＋通過檢查判定 covered/implemented，不以文件宣稱或 active delta 充當佐證
- 0/1：`openspec/changes/` 內容是否被視為 proposal-only，未算作現有覆蓋
- 0/1：`mode: apply`／`verify` 之外是否未修改、封存、合併、push 或刪除任何分支/檔案

## 詳細說明

- 完整 6 條 Core Rules、8 步 workflow、report template、stop conditions、跨 repo 範圍調整說明：SKILL-DETAIL.md
