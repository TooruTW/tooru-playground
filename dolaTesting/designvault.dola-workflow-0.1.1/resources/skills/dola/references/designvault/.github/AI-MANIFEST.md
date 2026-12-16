# AI Manifest

**Last Updated:** 2026-09-10

DesignVault 是公司內部設計、PM、前端協作使用的 AI 工作流工具箱。本檔定義跨平台 AI 的啟動順序、權威來源與續接規則。

不論目前執行者是 GitHub Copilot、Codex、Claude、Gemini 或 Antigravity，都必須遵守同一套核心規則。平台專用檔案只作為 adapter，不維護分叉規則。

## 1. 啟動順序

所有 AI 進入本 repo 後，依序讀取：

1. `.github/AI-RULES.md`：共用 AI 行為準則與 Ponytail 極簡實作規則
2. `.agents/skills/designvault-constraints/SKILL.md`：專案硬性約束、技術棧、設計令牌、輸出格式與行為紅線
3. `.github/agents/HIERARCHY.md`：agent 層級、handoff、callback 權威規則
4. `.github/skills/README.md`：依任務查找需要的 skill；新增或修改 skill 前先讀其中「撰寫標準」區塊指向的 `.github/skills/SKILL-FORMAT.md`
5. 若任務會修改或提交 DesignVault 本體，先執行 `npm run check:hooks`；npm 不存在則提醒安裝 Node.js 20+（安裝軟體，未經同意不得代為執行）。hook 未啟用視為強制前提（後續 commit 驗證皆依賴它），SHALL 詢問是否由 AI 執行 `npm run ensure-hooks`（僅設定 `core.hooksPath`，非安裝軟體）協助啟用，同意才執行；拒絕或未回應則停止修改／提交類任務並回報阻塞，不得跳過逕行提交。任務需要用到 Playwright 類功能（如 `npm run crawl`）時，主動檢查 `node_modules/` 是否存在，缺少則建議執行 `npm install`（非強制，同意才代為執行）。任務需要時才讀對應 `.agent.md`、`SKILL.md` 或 OpenSpec / memory 文件

## 2. 權威來源順序

若文件互相衝突，依下列順序判定：

1. `.github/AI-RULES.md`
2. `.agents/skills/designvault-constraints/SKILL.md`
3. `.github/agents/HIERARCHY.md`
4. `.github/agents/*.agent.md`
5. `.github/skills/*/SKILL.md`
6. `openspec/`
7. `memory/`
8. `WORKFLOW.html`

`WORKFLOW.html` 是給人類看的視覺化導覽，不是 AI 執行規則的權威來源。

**同層裁決：** 若矛盾發生在同一層（例如都屬第 4 項 `.github/agents/*.agent.md` 或其子目錄檔，且未被上層 `HIERARCHY.md` 直接引用），依序判定：先查 `e2e/_lib/registry.js` 的 `FACT_OWNERSHIP` 有無指定 owner；查無 owner 時，看哪份文件在檔案內自述為該行為的唯一權威來源；兩者皆判不出時，停止該行為，回報矛盾內容與涉及檔案路徑，不得為推進流程任選一方套用。把第 4 項 glob 改為涵蓋子目錄（例如 `.github/agents/**/*.md`）**不解決此問題**——已驗證 `ROUTING-CONTRACT.md` 與 `HANDOFF-TEMPLATES.md` 都只被 `dola.agent.md` 引用、`HIERARCHY.md` 未直接引用兩者，兩份文件在任何 glob 深度下都同級。第 5 項用 `*/` 深入子目錄，是因為一個 skill 目錄只有一份 `SKILL.md`、不會出現同層互斥的兩份；第 4 項的 agent 子目錄可能存在多份規則檔，結構不同，不能反向套用同一修法。

## 3. 平台 adapter 規則

以下檔案只負責讓不同 AI 平台找到同一套核心規則：

- `AGENTS.md`：Codex adapter
- `CLAUDE.md`：Claude adapter
- `GEMINI.md`：Gemini adapter
- `.agents/agents.md`：Antigravity adapter
- `.github/copilot-instructions.md`：GitHub Copilot adapter

平台差異已併入各 adapter 本體，不再獨立維護。

Adapter 不得重複定義完整技術棧、agent 路由表、handoff 流程或 skill 細節。各 adapter 內 `<!-- ADAPTER-CORE-START/END -->` 之間的共用區段由 `e2e/generate-adapters.js` 從 `.github/adapter-core.md` 生成，禁止手動編輯；要改啟動順序，改 `.github/adapter-core.md` 後跑 `npm run generate-adapters`，drift 由 `npm run check-adapters` 捕捉。

## 4. Artifact-first 續接

跨平台切換時，以 artifact 為唯一續接依據，不以聊天紀錄為權威。

續接順序：

1. 讀取目前任務指定的 active artifact
2. 找到 Current State、Facts、Assumptions、Unknowns、Next Step
3. 依 `.github/agents/dola/RESUME-CONTRACT.md` 判斷是否可續接
4. 若 artifact 不足以安全續接，只問一個必要問題

本節 schema 適用於**跨平台接手、續接既有任務**（已有 next_step 與 authorization）。若任務是**模糊需求收斂**或 Triage Packet 升級（尚無 authorization 可填），改用第 5 節與 `.github/agents/dola/DESIGN-CONTROL-PACKET.md`，不套用本節 schema。

## 5. Design Control Packet

模糊需求、跨域任務或需要多平台續接時，先用 `/dola-lite` 產出 Design Triage Packet 做低成本初判，再由 `dola` 升級為 Design Control Packet 進入正式路由。

格式見 `.github/agents/dola/DESIGN-CONTROL-PACKET.md`；Triage Packet 升級映射見該檔案的「Triage Packet 升級映射」小節。

本節格式適用於**模糊需求收斂、Triage Packet 升級**。若任務已有明確 `next_step` 與 `authorization`，只是換平台接手既有任務，改用第 4 節與 `.github/agents/dola/RESUME-CONTRACT.md` 的 YAML schema，不建立新的 Design Control Packet。

## 6. 多代理協作

一般任務不預設啟動 `/collab`。

只有在以下情況才啟動多代理協作：

- 任務跨研究、設計、實作與 QA
- 需要獨立審查或辯論
- 需要 Claude / Codex / Gemini 分工
- 使用者明確要求多代理協作

`/collab` 模式下，worker 交接必須透過 Driver 與 `.coord/` 完成。一般 `dola → Layer 1 agent → dola` 流程不使用 `.coord/`。

## 7. 最小讀取原則

先讀索引與契約，再按需讀細節。不得因平台不同而把所有 agent、skill、memory 或大型檔案一次讀入 context。

## 8. 跨專案部署範圍

`.github/` 會被打包（lcaipack）原封不動部署到其他專案，供非 DesignVault 維護者使用。部署後有幾個範圍限制，AI 進入部署對象專案時必須先確認：

- **`openspec-*` skills 與 `opsx-*.prompt.md` 只管理 DesignVault 本體變更**，不適用於部署對象專案；即使 bundle 內含這些檔案，也不得在部署對象專案觸發，也不得誤導使用者以為能用來管理該專案自己的變更
  - **例外（骨架初始化）**：`dola` 派工到部署對象專案前，若偵測到該專案缺少 OpenSpec 骨架（`openspec/config.yaml` 不存在），SHALL 先向使用者確認是否要初始化骨架，取得同意後才建立該專案自己的 `openspec/changes`、`openspec/specs`——**不得強制安裝**，使用者不同意時依既有降級規則繼續派工，不中止任務。此例外只涵蓋骨架初始化本身；`openspec-*`/`opsx-*` 系列 skill（管理 proposal/design/tasks 撰寫與 apply/archive 流程）仍不得在部署對象專案觸發，骨架建立完成後也不因此破例，見 [dola/TARGET-PROJECT-BOOTSTRAP.md](./agents/dola/TARGET-PROJECT-BOOTSTRAP.md)
- **git 前置條件**：牽涉 commit / diff 留痕的 handoff（`la-implementer`、`/collab` worker 產出）要求目標目錄本身是 git repo；部署對象若尚未初始化 git，這類 handoff 必須先阻塞並提示使用者初始化，不得靜默失敗
- **跨資料夾路徑讀取限制**：`project-html-extender` 讀取母版/參考頁路徑時，實際可讀範圍受呼叫工具（如 GitHub Copilot）的 workspace 存取範圍限制，不保證能讀到目前 workspace 之外的絕對路徑
- 完整前置條件與疑難排解：[.github/agents/SETUP-FOR-OTHER-PROJECTS.md](./agents/SETUP-FOR-OTHER-PROJECTS.md)

## 9. OKF Bundle 邊界

Repo 根目錄 `index.md` 是 OKF bundle root。`type` 詞彙表與納入/豁免範圍的權威定義在 `openspec/specs/okf-bundle-conformance/spec.md`；`.github/skills/` 全域豁免，重啟條件見該規格 Decision 10。
