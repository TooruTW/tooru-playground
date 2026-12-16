---
name: workflow-sync
description: "Git push 前的 OpenSpec 健康檢查——掃描孤兒 changes、spec drift 與過時的 WORKFLOW.html 清單，自動修正可機械化項目，對需要人工決策的項目逐一詢問。Push 前可能存在 OpenSpec 漂移時使用。"
---

# workflow-sync（Codex adapter）

這是 Codex 的 project skill entry；完整規則仍以 canonical skill 為準。

## 執行

1. 先讀 `.github/skills/workflow-sync/SKILL.md`。
2. 需要完整流程、範本或除錯規則時，再讀同目錄的 `SKILL-DETAIL.md`（若存在）。
3. 完全依 canonical skill 執行，不在 adapter 複製或改寫規則。
