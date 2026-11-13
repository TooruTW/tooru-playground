# .github — AI 協作組件

**Last Updated:** 2026-09-04

`.github/` 放共用規範與三類 AI 協作元件；所有 coding 類任務的 Ponytail 極簡實作規則由 `AI-RULES.md` 統一對各平台 AI 生效：

```text
.github/
├── AI-RULES.md # 跨平台共用行為準則
├── prompts/   # 使用者入口：/dola、/a11y、/opsx:apply
├── agents/    # AI 角色：負責判斷、實作、審查或轉派
└── skills/    # 領域手冊：被 prompt 或 agent 按需載入
```

## Prompts

| Prompt | 用途 |
| --- | --- |
| `/dola` | 主調度入口 |
| `/dola-lite` | 低成本需求初判，產出 Design Triage Packet 後交給 `/dola` |
| `/repo-hygiene` | Repo 衛生檢查與不定期維護 |
| `/design-review` | 設計稿審查 |
| `/defensive-design` | 防禦性設計檢查 |
| `/a11y` | 無障礙審查 |
| `/opsx:propose` | 建立 OpenSpec 提案 |
| `/opsx:apply` | 實作 OpenSpec 任務 |
| `/opsx:explore` | 探索與釐清需求 |
| `/opsx:archive` | 封存完成變更 |

## Agents

主流程：

```text
使用者 → prompt → dola → Layer 1 agent → dola → 下一步
```

核心清單：

| Agent | 定位 |
| --- | --- |
| `dola-lite` | 低成本需求初判、Step 0 快路徑比對、產出 Design Triage Packet，不直接實作 |
| `dola` | 主調度 |
| `la-design` | 設計規劃與審查 |
| `html-generator` | HTML 路由入口；標案後台 demo 會導入標準框架流程 |
| `la-planning` | 任務拆解 |
| `la-implementer` | 程式碼實作 |
| `la-quality` | 品質審查 |

輔助清單：

| Agent | 定位 |
| --- | --- |
| `demo-html-generator` | 標案型靜態 HTML demo；後台類統一沿用 `admin-html-generator-kit` 的合併公版規則 |
| `project-html-extender` | 既有專案頁面延伸 |
| `fork-verifier` | 背景深度驗證 |
| `primevue-assistant` | PrimeVue 專家輔助 |

詳細規則見 [agents/HIERARCHY.md](./agents/HIERARCHY.md)。

## Skills

常用 / 專用 / legacy 分類見 [skills/README.md](./skills/README.md)。

補充：標案後台 HTML 統一由 `demo-html-generator` 讀取 `admin-html-generator-kit`；自然語言規則只維護在 `design.md`，SA 與 AI 規格由腳本產生。

## 協作規則

- Prompt 只負責啟動流程，不塞大量規則。
- Agent 只保留角色、輸入/輸出契約、handoff。
- Skill 放細節、檢查表、模板與執行步驟。
- Coding 類任務的極簡實作策略統一以 `AI-RULES.md` 為準，不在各 prompt / agent / skill 重複維護分叉版本。
- Layer 1 agent 完成後回呼 `dola`，不自行串接下一個 Layer 1。
