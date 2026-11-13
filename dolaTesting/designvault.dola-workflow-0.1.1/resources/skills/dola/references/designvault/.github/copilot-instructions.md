# Copilot Instructions — DesignVault

**Last Updated:** 2026-11-06

本檔是 GitHub Copilot 的 repository-wide custom instructions adapter，只保留 Copilot 入口資訊，不維護 DesignVault 規則的分叉版本。

<!-- ADAPTER-CORE-START -->
<!-- 由 e2e/generate-adapters.js 從 .github/adapter-core.md 生成，勿手動編輯 -->
## 啟動順序

1. 先讀 `.github/AI-MANIFEST.md`。
2. 遵守 `.github/AI-RULES.md`。
3. 遵守 `.agents/skills/designvault-constraints/SKILL.md`。
4. 依 `.github/agents/HIERARCHY.md` 判斷路由與 handoff。
5. 依 `.github/skills/README.md` 查找需要的 skill。
<!-- ADAPTER-CORE-END -->

Ponytail 極簡實作規則另見 `.github/skills/ponytail/SKILL.md`（已含於 `.github/AI-RULES.md` 強制載入路徑）。

## 可用 Prompts

在 Copilot Chat 輸入 `/` 可以呼叫以下 prompts：

<!-- PROMPTS-TABLE-START -->
<!-- 由 e2e/generate-doc-blocks.js 從 .github/prompts/ 目錄生成，勿手動編輯 -->
| Prompt | 用途 |
| --- | --- |
| `/a11y` | 執行無障礙檢驗（網站無障礙規範 115.05，依 WCAG 2.2，含 TW-01～TW-06 驗收慣例） |
| `/defensive-design` | 執行防禦性設計審計 — UI 韌性、5 種狀態、Nielsen 啟發式方法 |
| `/design-review` | 執行設計審查 — 視覺一致性、設計系統合規、交付準備 |
| `/dola-lite` | 低成本需求初判，產出 Design Triage Packet |
| `/dola` | 載入 Dola 主調度，派發並續跑多代理工作流程到終態 |
| `/grill-me` | 對一個計畫、決策或想法跑一場深度訪談，逐題問到雙方有共識再動手 |
| `/opsx-apply` | Implement tasks from an OpenSpec change (Experimental) |
| `/opsx-archive` | Archive a completed change in the experimental workflow |
| `/opsx-explore` | Enter explore mode - think through ideas, investigate problems, clarify requirements |
| `/opsx-propose` | Propose a new change - create it and generate all artifacts in one step |
| `/repo-hygiene` | Repo 衛生檢查與不定期維護，掃描垃圾檔、重複定義、ignore drift 與可安全清理項 |
<!-- PROMPTS-TABLE-END -->

不確定要做什麼時，先用 `/dola-lite` 做初判，或直接用 `/dola` 加上任何描述。

## 標案 / 後台 HTML demo 路由

單一權威路徑見 `.github/agents/dola/ROUTING-CONTRACT.md` 的「標案 HTML 單一路徑」章節，不在本檔複述。
