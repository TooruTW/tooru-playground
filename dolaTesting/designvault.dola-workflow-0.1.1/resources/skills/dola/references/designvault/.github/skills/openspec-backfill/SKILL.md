---
name: openspec-backfill
description: 將已完成但缺少規格記錄的實作、流程或文件變更回填為 OpenSpec artifact（mode: change）；或從尚未歸屬單一變更、已有程式碼但缺少規格覆蓋的系統回推 capability baseline spec（mode: baseline）。當變更先實作後才需要補 proposal/design/tasks、歷史工作必須文件化，或既有程式碼沒有規格覆蓋且無法歸屬單一變更時使用。
caller: dola
license: MIT
metadata:
  author: design-team
  version: "1.1"
---

# openspec-backfill

OpenSpec 回填入口，依 `mode` 分兩種用途，共用「標示回填性質、區分事實與推論」紀律。

## 何時用

- `mode: change`（預設）：已完成修改但沒先走 `/opsx:propose`，需要補齊原因、範圍與取捨
- `mode: baseline`：既有程式碼運作已久，`openspec/specs/` 完全沒有覆蓋，且找不到單一 PR/commit 可歸因
- 要把聊天紀錄、PR、commit、artifact 或現有程式碼轉成可保存的 OpenSpec 文件
- 要降低之後 AI 無法理解歷史決策或現況的風險

## 輸入契約

- `mode`: `change` | `baseline`，預設 `change`
- `change` 模式：`change_summary`（必填）、`evidence`（必填）、`target_change_id`（選填）
- `baseline` 模式：`capability_scope`（必填，建議依橫切能力分組）、`code_paths`（必填）、`known_gaps`（選填，需排除的不採用來源，如孤立分支）

## 輸出契約

- `change` 模式：`proposal.md`、`design.md`（無則標 n/a）、`tasks.md`、`archive_note`
- `baseline` 模式：每個 capability 一份 `spec.md` 草稿（寫在審查位置，不直接落地正式 baseline）、`backfill_note`（標示來源為程式碼回推）、`coverage_gaps`（無法判斷意圖的行為）
- 降級行為：evidence 或 code_paths 不足時列出缺口，不得自行假設

## 執行步驟

1. `change` 模式：用 evidence-gathering 萃取 facts → 轉成 proposal/design/tasks → 標明 backfill 性質
2. `baseline` 模式：依 code_paths 讀程式碼 → 每條 spec 附證據路徑 → 意圖含糊處寫入 coverage_gaps → 排除 known_gaps
3. 兩種模式都不把推測寫成既定決策，evidence 不足時列出 missing evidence

## 驗收條件

- 0/1：是否清楚標示回填性質（backfill／程式碼回推），不假裝事前提案
- 0/1：是否區分已完成事實與事後推論
- 0/1：`baseline` 模式下每條 spec 是否附程式碼證據路徑
- 0/1：是否排除已知不採用來源，未與孤立分支或已清空的舊 spec 混淆

## 詳細說明

- 完整輸出文件骨架、baseline 模式逐步操作細節、範例：SKILL-DETAIL.md
