---
name: dola
description: 使用 Dola 調度 DesignVault 設計、HTML、實作與品質工作流程，並依任務持續至終態。
---

# Dola 工作流程

此 Skill 包含 DesignVault 工作流快照。呼叫本 Skill 時，先取得本 SKILL.md 所在的絕對目錄，以下稱為 `skillDir`；`vaultRoot` 為 `skillDir/references/designvault`。以目前使用者的工作目錄作為目標專案，不要將參考快照視為目標專案。

1. 依序讀取 `vaultRoot/.github/AI-MANIFEST.md`、`vaultRoot/.github/AI-RULES.md`、`vaultRoot/.agents/skills/designvault-constraints/SKILL.md`、`vaultRoot/.github/agents/HIERARCHY.md`、`vaultRoot/.github/skills/README.md` 與 `vaultRoot/.agents/skills/dola/SKILL.md`。
2. 執行 Dola 入口契約。來源文件提到 DesignVault 自身的 `.github/`、`.agents/` 及其相對文件時，從 `vaultRoot` 解析；明確指目標專案、工作目錄、輸出或 git 的路徑仍從目標專案解析。
3. 依路由讀取快照中的契約與技能；可用原生子代理時提供 `vaultRoot` 的絕對路徑，否則按 Dola 的 inline fallback 執行並等待結果。保留使用者指定的交付目錄。
4. 外部工具、MCP、git 或原生代理不可用時，依原契約降級或回報缺口，不假稱已執行。快照不含 DesignVault 本體的 git 歷史與維護工具，更新摘要與本體專用 OpenSpec 流程不能等同本體執行；不得修改快照來冒充更新。

快照中可能有源專案專用腳本或資產引用；執行前先確認其相依存在及適用於目標環境，缺失時回報。

封裝快照沒有獨立的 DesignVault Git repository：功能選單可執行 `node <vaultRoot>/.github/agents/dola/scripts/discovery.js --menu`；不要對快照執行 `--startup`、`--updates` 或 `--mark-seen`，以免誤讀或修改目標專案的 Git 狀態。更新摘要應回報不可用。
