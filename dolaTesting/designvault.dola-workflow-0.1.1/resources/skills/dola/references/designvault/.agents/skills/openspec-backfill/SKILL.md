---
name: openspec-backfill
description: 將已完成但缺少規格記錄的實作、流程或文件變更回填成 OpenSpec artifact，或從既有程式碼回推 capability baseline spec。
caller: dola
allowed-tools: Bash(openspec:*)
---

# openspec-backfill（Codex adapter）

這是 Codex 的 discovery 入口；完整規則仍以 canonical skill 為準。

## 執行

1. 先讀 `.github/skills/openspec-backfill/SKILL.md`。
2. 需要完整流程、範本或除錯規則時，再讀同目錄的 `SKILL-DETAIL.md`。
3. 完全依 canonical skill 執行，區分 `change` 與 `baseline` 模式，不把推測當成事實。

## 邊界

- 只有使用者要求回填歷史變更或建立 baseline spec 時才使用。
- 不另建第二份 OpenSpec 規則；若 canonical skill 與本 adapter 描述不同，以 canonical skill 為準。
