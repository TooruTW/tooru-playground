---
name: openspec-gap-audit
description: 反向稽核既有程式碼實作能力與 openspec/specs/ 規格的落差，產出可審查的 spec 變更計畫。
caller: dola
allowed-tools: Bash(openspec:*)
---

# openspec-gap-audit（Codex adapter）

這是 Codex 的 discovery 入口；完整規則仍以 canonical skill 為準。

## 執行

1. 先讀 `.github/skills/openspec-gap-audit/SKILL.md`。
2. 需要分類矩陣、報告範本或跨 repo 細節時，再讀同目錄的 `SKILL-DETAIL.md`。
3. 依 implementation evidence 對照 canonical specs，區分 covered、partial、missing、proposal-only、aspirational 與 blocked。

## 邊界

- 使用者問「已經實作但 spec 沒寫什麼」時使用，不用來取代一般 compliance 或 archive 檢查。
- 除非 canonical skill 明確指定，audit 不直接建立、修改、封存或刪除變更。
