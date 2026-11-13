---
name: openspec-compliance-check
description: 檢查實作、文件或流程變更是否符合 OpenSpec proposal、design 與 tasks 的約定。
caller: la-quality
allowed-tools: Bash(openspec:*)
---

# openspec-compliance-check（Codex adapter）

這是 Codex 的 discovery 入口；完整規則仍以 canonical skill 為準。

## 執行

1. 先讀 `.github/skills/openspec-compliance-check/SKILL.md`。
2. 依 canonical skill 讀取 proposal、design、tasks 與實際變更證據。
3. 回報 scope、task、design、out-of-scope、missing evidence 與 next step，不以猜測補證據。

## 邊界

- 在 apply 後、archive 前，或使用者明確要求合規檢查時使用。
- 這個 adapter 不取代 canonical skill，也不自行修改規格或程式碼。
