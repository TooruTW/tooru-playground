# Skills 索引

**Last Updated:** 2026-11-06

## 撰寫標準

新增或修改任何 skill 前，先讀 `SKILL-FORMAT.md`（快速參考）與 `SKILL-FORMAT-DETAIL.md`（完整契約、範本、agent 解耦規則）。這是 skill 撰寫標準唯一真相；`_core/` 下標記「已廢止」的文件已停止維護。修改或提交 DesignVault 前，先依 `.github/AI-MANIFEST.md` 執行 `npm run check:hooks`；環境安裝與 SourceTree 說明見 `docs/team-onboarding.md`。

> **`SKILL-FORMAT.md` 為現行且唯一有效標準，無落日期程（狀態更新 2026-09-04）**：2026-08-19 曾裁決改採 skill-forge 標準（頂層 `skills/`），但執行遷移的 `skill-canonical-layout-migration` 已於 2026-09-03 裁決丟棄——頂層 `skills/` 與 lcaipack 部署契約互斥，`.github/` 就是打包出貨的完整範圍，skill 遷出後部署對象將取不到任何 skill，等於目標本身失效（Phase 0 LF 正規化與 Phase 1 `paths.js` 收斂與搬遷無關，保留不回退）。`caller:` 等既有欄位維持合法。**已裁決（2026-09-04）**：不採用 skill-forge，vendored 的 create-skill／eval-skill／init-eval-infra 已移除；`SKILL-FORMAT.md` 是唯一標準，無後續遷移計畫。背景見 `openspec/changes/archive/2026-09-03-skill-canonical-layout-migration/design.md` 的 Blocking Issue 段落、`archive/2026-08-20-skill-standard-authority/` 與 `archive/2026-09-04-skill-forge-adoption-closure/`。引入第三方 skill 工具鏈前仍須通過相容性 spike。

撰寫 `description` 或任何指向句的措辭品質時，參考 `writing-for-agents`；結構規範仍以上述兩份文件為唯一權威，`writing-for-agents` 不重複定義。

補充：Ponytail 極簡實作規則是獨立 skill，定義在 `ponytail/SKILL.md`；`.github/AI-RULES.md` 只保留一行強制載入指示。專案技術棧、設計令牌與輸出紅線則集中在 `.agents/skills/designvault-constraints/SKILL.md`。`.agents/skills/dola/SKILL.md` 是 `/dola` 的跨平台 canonical 執行入口，`.claude/skills/dola/SKILL.md` 只做 Claude Code 薄轉接；主調度規則仍以 `.github/agents/dola.agent.md` 為準。

`/dola-lite` 同一套分層：canonical 在 `.agents/skills/dola-lite/SKILL.md`，Claude Code 薄轉接在 `.claude/skills/dola-lite/SKILL.md`，角色邊界與 Step 0 表以 `.github/agents/dola-lite.agent.md` 為準。兩組入口的存在性由 `npm run validate:platforms` 檢查（`DOLA_NATIVE_ENTRIES` 與 `DOLA_LITE_NATIVE_ENTRIES`）。

跨平台 skill 登錄：共用 skill 的 canonical 在 `.github/skills/<name>/`，Codex 薄 adapter 在 `.agents/skills/<name>/` 並附 `.agents/skills/<name>/agents/openai.yaml`；PrimeVue 子 skill 對應 `primevue-<sub>`。OpenSpec CLI 產生的四個入口是完整 generated mirror，必須與 canonical 同步。Claude-only skill 才放在 `.claude/skills/`，ownership 與遺漏檢查由 `npm run validate:platforms` 負責。Codex 選單顯示：`.agents/skills/<name>/agents/openai.yaml` 的 `display_name` 必須使用完整 skill ID（與目錄及 `SKILL.md` frontmatter 的 `name` 相同），讓選單第一欄直接顯示可呼叫的 `$skill-name`；`short_description`、`default_prompt` 與 `SKILL.md` frontmatter 的 `description` 以繁體中文維護，必要技術名詞保留原文。修改描述時同步 canonical、Codex adapter 與 generated mirror，再執行平台驗證。

## 常用

| Skill | 用途 |
| --- | --- |
| `ponytail` | 極簡實作判斷：七階梯排除不必要程式碼，所有 coding 類任務皆適用 |
| `agent-dispatch-center` | 設計審查多視角調度中心（供 la-design 呼叫，非工作流 agent 路由） |
| `collab` | 跨功能多代理協作 |
| `repo-hygiene` | 不定期檢查垃圾檔、重複定義與 ignore drift |
| `gate-friction-review` | 重審現行驗證閘門：分出安全不變量與降級候選，產出降級建議清單交使用者裁決，不自行降級 |
| `project-scan` | 掃描既有專案設計模式 |
| `code-review` | 程式碼審查 |
| `a11y` | 無障礙檢驗入口：115.05 規範＋TW 驗收慣例掃描、修復（附前後對照報告）、客戶提問回覆與 gate 簽核 |
| `evidence-gathering` | 單輪有界證據蒐集：先定 scope 與 stop 點，跑完一輪就停，查不到就標記 assumption/unknown，不換關鍵字追查 |
| `memory-scar-tissue` | 將團隊已付出代價的錯誤轉化為可觸發的 scar memory |
| `grilling` | 深度訪談收斂 primitive：一次一題、決策樹逐支往下走，沒共識前不動手 |
| `grill-me` | `grilling` 的使用者手動入口，只在使用者主動呼叫時執行 |
| `to-questionnaire` | 把答不出來的決策轉成問卷交給知道答案的人填，只在使用者主動呼叫時執行 |
| `writing-for-agents` | 給 agent 讀的文件（description、AGENTS.md/CLAUDE.md 指向句）措辭品質方法論 |
| `extract-to-lcpack` | 封裝既有功能或完整工作流為 LC-AI-Pack，檢查部署相依、安裝與市集上架需求 |

## 設計與 Figma

| Skill | 用途 |
| --- | --- |
| `design-rules` | 設計規則驗證 |
| `design-system-foundations` | 設計稿審核基準 |
| `tailwind-arbitrary-values` | Tailwind arbitrary value 紀律與稽核 |
| `icon-generator` | 產出 Lucide 風格新 icon SVG，驗證後可直接建成 Figma 元件或輸出對照預覽 |
| `figma-token-sync` | Figma Token 同步 |
| `figma-audit-design-system` | Figma 設計系統稽核 |
| `figma-extract-design-system` | Figma 設計系統萃取 |
| `figma-team-member-audit` | Figma 跨團隊成員與違規帳號稽核 |

## 品質與無障礙

| Skill | 用途 |
| --- | --- |
| `test-strategy` | 不以 100% coverage 為唯一標準，聚焦核心邏輯、權限、錯誤處理與 validator 測試 |
| `a11y-landmarks` | 定位點、Landmark 與 accesskey 注入（唯一定義處） |
| `a11y-website-audit` | 已部署 URL 稽核（115.05 規範，輸出 C 碼｜WCAG）；另含 `a11y-evidence` 截圖擷取與修復對照報告工具 |
| `defensive-design` | 防禦性設計檢查 |
| `rwd-mobile-first-auditor` | 行動優先與 RWD 稽核 |
| `usability-testing` | 易用性測試 |

## 文件與研究

| Skill | 用途 |
| --- | --- |
| `ux-docs` | UX 文件 |
| `closing-report` | 結案文件 |
| `design-review-report` | 設計審查 HTML 報告 |
| `color-scale` | 色階生成 |
| `knowledge-loop` | 知識萃取迴圈（KAL）：不設 stop 點，查不到就換關鍵字繼續搜尋，多輪迭代到每個決策都有 citation 才收斂 |

## OpenSpec

Codex CLI / VS Code 的專案 skill 入口位於 `.agents/skills/`，可直接輸入 `$skill-name` 呼叫；這些入口是薄 adapter，完整規則仍以本索引下的 canonical skill 為準。Claude / Copilot 的 slash command 入口由各平台 adapter 維護。

| Skill | 用途 |
| --- | --- |
| `openspec-explore` | 探索需求 |
| `openspec-propose` | 建立提案 |
| `openspec-apply-change` | 實作變更 |
| `openspec-archive-change` | 封存變更 |
| `workflow-sync` | Push 前工作流檢查 |
| `openspec-backfill` | 將已完成但缺少規格記錄的變更回填成 OpenSpec artifact；或從既有程式碼回推 baseline spec |
| `openspec-compliance-check` | 檢查實作變更是否符合 OpenSpec 規格 |
| `openspec-gap-audit` | 反向稽核既有程式碼實作能力與現有 spec 的落差，產出可審查的變更計畫 |
| `sa-openspec-mapper` | 把 SA 互動式 HTML 原型轉成 OpenSpec capability map、change 草稿，並對 SA/Mock/OpenAPI/Backend 做跨來源規格漂移比對 |

## 專用 / Legacy

| Skill | 用途 |
| --- | --- |
| `page-generator` | 舊案 Bootstrap 5 頁面生成 |
| `admin-html-generator-kit` | 標案後台 HTML 唯一 canonical 入口；只維護 `design.md`，自動產生 SA 使用包與 AI runtime contract |
| `primevue` | PrimeVue 專家輔助豁免專案 |
| `vite-storybook-setup` | Vite + Vue Storybook 建置、跨專案預檢、Docs 固定覆蓋層／mock 契約驗收與雙語文件 |
| `vue-development` | Vue 開發任務的強制載入入口；完整規則見 `vue-development/SKILL-DETAIL.md`，涵蓋 SFC 結構、元件邊界、非同步狀態及依目標專案套用的 PrimeVue／Tailwind；既有元件僅經使用者同意才升級，`la-implementer` caller。`la-quality` 只在 `code`／`full` 的受審範圍含 Vue 實作時直接唯讀參考細則，不觸發此 skill |

Codex 的 PrimeVue 子 skill 入口：`$primevue-improve-checklist`、`$primevue-lookup-primevue`、`$primevue-preset-create`、`$primevue-preset-update`、`$primevue-theme-inspector`。不在本索引的 Codex 原生 skill：`designvault-constraints`（專案硬約束，`CLAUDE.md` 啟動順序第 3 步，實體在 `.agents/skills/designvault-constraints/`）、`playwright-cli`（Codex 原生，`.agents/skills/playwright-cli/`，Claude 側於 `.claude/skills/playwright-cli/` 鏡射）與 `quick-tunnel`（Codex 原生，`.agents/skills/quick-tunnel/`，Claude 側於 `.claude/skills/quick-tunnel/` 鏡射）；三者皆由 `e2e/_lib/registry.js` 的 `CODEX_NATIVE_SKILLS` 登錄，不受本索引普查規則約束。
Quick Tunnel 的 `--preview` 提供不改來源檔案的倒數疊加，`--watch-dir` 提供整頁刷新；CSP、HMR 與建置預覽限制見 [操作說明](../../.agents/skills/quick-tunnel/SKILL.md)。對 Dola 說「功能選單」或「更新摘要」可探索目前能力與未讀變更；行為見 [DISCOVERY.md](../agents/dola/DISCOVERY.md)。
