# Adapter Core — 平台 adapter 共用區段的單一來源

本檔是 `e2e/generate-adapters.js` 的輸入。五份平台 adapter（`CLAUDE.md`、`AGENTS.md`、`GEMINI.md`、`.agents/agents.md`、`.github/copilot-instructions.md`）中 `<!-- ADAPTER-CORE-START/END -->` 之間的內容由本檔生成，不得手動編輯下游區段；要改啟動順序，改這裡再跑 `npm run generate-adapters`。

<!-- CORE-BLOCK-START -->
## 啟動順序

1. 先讀 `.github/AI-MANIFEST.md`。
2. 遵守 `.github/AI-RULES.md`。
3. 遵守 `.agents/skills/designvault-constraints/SKILL.md`。
4. 依 `.github/agents/HIERARCHY.md` 判斷路由與 handoff。
5. 依 `.github/skills/README.md` 查找需要的 skill。
<!-- CORE-BLOCK-END -->
