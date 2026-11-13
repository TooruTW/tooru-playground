# DesignVault Dola 工作流程

**Last Updated:** 2026-11-06

此套件將 DesignVault 的 Dola 入口和工作流參考資料封裝為一個 Skill，來源為本倉庫 `.github/`、`.agents/skills/` 與 `e2e/_lib/registry.js` 的已追蹤檔案。版本 0.1.1 為待安裝與功能驗證的候選版本。

## 內容與共同版本

`resources/skills/dola/` 包含入口及 DesignVault 快照；入口、路由、角色與技能契約必須一起更新，故使用同一個套件版本。快照保留來源檔案結構，入口指示執行者從快照解析 DesignVault 自身引用，目標專案仍使用目前工作目錄。

## 部署目標與安裝效果

此套件宣告一個 Skill；實際目的地由 LC-AI-Pack 的 Host、surface 與 Project／Global scope 決定。Codex 與 Claude Code 的目的地和支援能力必須以部署計畫確認。套件沒有 setup 命令或 MCP 設定，預期只部署 Skill 目錄；不宣稱修改 `AGENTS.md` 或 `CLAUDE.md`。

## 安裝確認

1. 在桌面工具選含 `lcpack.json` 的來源目錄，確認格式驗證與 Deployment Plan，於隔離測試環境安裝。
2. 在目標 AI 工具呼叫 `$dola` 或其 Skill 入口，確認它讀取安裝後 Skill 的快照，且能按需求完成至少一項代表性流程。
3. 分別測試需要的 Host、scope、路由、子代理及外部工具；缺少能力或引用時記錄阻擋。格式驗證通過不等於工作流驗證通過。

## 需求與限制

部分功能需 Node.js、git、Figma MCP 或其他外部工具，依對應流程而定。本快照不含 DesignVault git 歷史、根目錄維護腳本、OpenSpec 與 memory；本體專用維護、更新摘要及 OpenSpec 管理不能保證運作。外部目標專案仍依原規則處理 OpenSpec 骨架。快照含跨檔引用及腳本，尚未逐條驗證，不能宣稱所有工作流或平台皆可用。尚未測試市集伺服器上傳與審核。
