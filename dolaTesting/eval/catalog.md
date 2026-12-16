# dola 子 skill 清單

**來源**：`designvault.dola-workflow-0.1.1/resources/skills/dola/references/designvault/`，共 58 個子 skill。
**掃描日期**：2026-11-13

- `.agents/skills/<name>/SKILL.md`：薄 adapter，只負責指向 canonical 版本。
- `.github/skills/<name>/`：canonical 本體，內含規則、範本、腳本。共 48 個子 skill 有 canonical 本體。
- 下列 10 個沒有 canonical 本體，內容直接寫在 `.agents/` 或其他位置：`dola`、`dola-lite`、`designvault-constraints`、`playwright-cli`、`quick-tunnel`、`primevue-*`（5 個）。

## 先看這裡：會影響實驗設計的發現

### 1. dola 一定會先停下來問使用者

`.agents/skills/dola/SKILL.md` 的「首次需求目標閘門」規定，每個新任務都要先詢問並等使用者確認以下事項，確認前不得路由或實作：

- 要產出什麼。
- 新案還是延伸既有系統。
- 受眾是誰。

而且**明文規定「不得把貼上的需求文件、立即執行要求」視為確認**，所以在 prompt 裡預先寫好答案也沒用。

**對實驗的影響**：如果只用 `claude -p` 跑一輪，dola 組幾乎一定停在提問，任務完成度是 0，這樣比較不公平也沒有意義。harness 要改成**多輪**：

1. 第一輪送出任務。
2. 偵測到 dola 在提問後，用 `--resume <session_id>` 送出案例預先寫好的回答（`answers.md`）。
3. 重複直到完成或達到輪數上限。

baseline 組則一次拿到同樣的資訊。dola 多出來的提問輪也算進它的 token 與耗時，因為這是它真實的使用成本。

連帶修改：harness 要拿掉 `--no-session-persistence`。每次執行的設定目錄都是全新的，所以不會累積狀態。

### 2. 很多子 skill 不在 dola 的路由文件裡

統計方式：在 `dola.agent.md`、`HIERARCHY.md`、`la-*.agent.md`、`agents/dola/` 中搜尋子 skill 名稱，看出現在幾個檔案。表中「路由提及」欄就是這個數字。

- 這只是字串搜尋的粗略指標。是 0 不代表一定路由不到，例如 `primevue-*` 是透過 `primevue` 間接到達。
- 但有 27 個是 0，代表**透過 dola 可能根本觸發不到**。

所以這批子 skill 的實驗，重點在先驗證「路由命中率」。

## 分層定義

| 層級 | 意義 | 處理 |
|---|---|---|
| **A** | 容器內只要 node、git 就能測，可以寫客觀的 check | 優先做 |
| **A+** | 同 A，但 fixture 要預先裝好 npm 套件，例如 primevue、tailwind | 把相依套件裝進 image 或 fixture |
| **B** | 需要瀏覽器、網路、Figma 或其他 CLI | 環境補齊後再做 |
| **C** | DesignVault 本體專用，套件 README 已說明不保證能用 | 只記錄「不可用」或冒煙測試，不做 A/B 比較 |
| **D** | 必須有真人互動 | 要有模擬使用者才能測，最後做 |
| **E** | 內部元件，不會單獨被使用 | 不單獨測，由其他案例間接覆蓋 |
| **X** | 有實際風險，例如動到真實帳號或把服務暴露到公網 | 不測 |

## 清單

「外部相依」欄是從 SKILL 內容的關鍵字推斷的。實際設計案例時，要再讀 canonical 本體確認。

### 1. 無障礙

| skill | 用途 | 外部相依 | 路由提及 | 層級 | 案例方向／check |
|---|---|---|---|---|---|
| `a11y` | 115.05 + TW 驗收慣例掃描、修復、gate 簽核 | playwright（掃描）、依賴 design-rules | 8 | A／B | 給一個有問題的 HTML；check：axe 違規數下降、修復沒有破壞結構 |
| `a11y-landmarks` | 注入導盲磚、landmark、accesskey | 無 | 1 | **A** | 給一個沒有 landmark 的頁面；check：解析 HTML，確認 `main`、`nav`、skip link、accesskey u/c/z 存在且只有一個 |
| `a11y-website-audit` | 掃描單一 URL，輸出 JSON／MD | playwright、axe-core、31 支腳本 | 0 | B | 容器內起本機伺服器；check：報告列出的問題和事先埋的問題比對 |

### 2. 設計系統、token、樣式

| skill | 用途 | 外部相依 | 路由提及 | 層級 | 案例方向／check |
|---|---|---|---|---|---|
| `design-rules` | 硬規則、軟規則、自由空間 | 部分內容涉及 Figma | 1 | A | 給一份違反規則的元件；check：埋入的違規被找到的比例 |
| `design-system-foundations` | 用 token 和既有稿審核新設計稿 | 需要圖片輸入 | 1 | A | fixture 放設計圖與 token；主觀評分為主 |
| `color-scale` | 從錨點色展開色階（OKLCH／RGB／HSL） | 7 支腳本 | 0 | **A** | 給 1～3 個錨點色；check：明度單調遞增、錨點色保留、格式正確 |
| `tailwind-arbitrary-values` | 稽核並替換 `p-[16px]` 這類寫法 | tailwind | 0 | **A+** | fixture 埋入各類 arbitrary value；check：可證明等價的有被替換、不可證明的保持不動 |
| `defensive-design` | 五狀態、Nielsen、版面韌性稽核 | 依賴 design-rules | 0 | **A** | 給一個缺 loading／empty／error 狀態的元件；check：埋入缺陷的召回率 |
| `icon-generator` | 產生 Lucide 風格 SVG | Figma（選用）、5 支腳本 | 0 | A／B | 只測 SVG 輸出模式；check：24px viewBox、stroke-width 2、round cap |

### 3. Figma

| skill | 用途 | 外部相依 | 路由提及 | 層級 | 案例方向／check |
|---|---|---|---|---|---|
| `figma-audit-design-system` | 稽核既有 Figma 設計系統 | Figma MCP | 4 | B | 需要一份測試用 Figma 檔 |
| `figma-extract-design-system` | 從畫面萃取元件 | Figma MCP | 4 | B | 同上 |
| `figma-token-sync` | Tokens Studio 同步到 Pencil | Figma、Pencil | 0 | B | 需要 Pencil 環境 |
| `figma-team-member-audit` | 掃描帳號成員、批次移除 | Figma 真實帳號 | 0 | **X** | 會動到真實團隊成員，不測 |

### 4. HTML、頁面產生

| skill | 用途 | 外部相依 | 路由提及 | 層級 | 案例方向／check |
|---|---|---|---|---|---|
| `admin-html-generator-kit` | 標案後台公版 HTML 生成規格 | primevue、6 支腳本 | 4 | A+ | 給 SA 需求；check：產出 HTML 只用公版 class、token，沒有寫死色碼 |
| `page-generator` | 舊案 Bootstrap 5 + Nunjucks 頁面 | bootstrap、nunjucks | 1 | **A+** | fixture 放既有切版；check：沒有新增自訂 class、nunjucks 能編譯 |
| `project-scan` | 掃描既有專案產出 design.md | 無 | 3 | **A** | 給既有專案；check：design.md 是否列出埋入的模式（主觀＋關鍵字） |
| `rwd-mobile-first-auditor` | RWD、行動優先、CWV 稽核 | 瀏覽器（CWV）、依賴 a11y／code-review | 0 | B | 靜態部分可以先在 A 層測 |

### 5. Vue、PrimeVue

| skill | 用途 | 外部相依 | 路由提及 | 層級 | 案例方向／check |
|---|---|---|---|---|---|
| `vue-development` | 建立、修改 Vue 元件 | vue | 2 | **A+** | 給需求；check：`vite build` 通過、vitest 通過 |
| `primevue` | PrimeVue 入口 | primevue | 2 | A+ | 由下列子 skill 覆蓋 |
| `primevue-lookup-primevue` | 強制查官方文件 | 網路 | 0 | B | 問題有標準答案；check：答案正確 |
| `primevue-theme-inspector` | 查官方主題 token | node_modules 中的 primevue | 0 | A+ | check：回答的 token 值與 node_modules 裡的一致 |
| `primevue-preset-create` | 從零建立 preset | primevue | 0 | A+ | check：preset 能被 import、使用專案 token |
| `primevue-preset-update` | 修改 preset 主題色 | primevue | 0 | A+ | check：只改了指定 token、沒有寫死色碼 |
| `primevue-improve-checklist` | 記錄技術債到 checklist | 無 | 0 | A | check：寫入 `develop-note/improve-checklist.md` 且格式正確 |
| `vite-storybook-setup` | 整合 Storybook | npm 網路安裝 | 1 | B | check：`build-storybook` 通過 |

### 6. 程式品質與測試

| skill | 用途 | 外部相依 | 路由提及 | 層級 | 案例方向／check |
|---|---|---|---|---|---|
| `code-review` | 結構化審查報告 | git | 1 | **A** | fixture 的 diff 埋入已知 bug；check：召回率與誤報數 |
| `test-strategy` | 務實的測試策略 | 無 | 0 | **A** | 給一段程式碼要求補測試；check：測試能跑、有涵蓋埋入的關鍵分支 |
| `ponytail` | 極簡實作 | 無 | 1 | **A** | 給一個容易過度設計的需求；check：功能測試通過，並比較產出行數 |
| `repo-hygiene` | 掃描垃圾檔、重複產物 | git | 3 | **A** | fixture 埋入垃圾檔；check：找到的比例、沒有誤刪 |
| `gate-friction-review` | 盤點驗證閘門 | git hooks | 2 | A | fixture 放一組 pre-commit 設定；主觀評分 |
| `playwright-cli` | 瀏覽器自動化 | playwright | 0 | B | 在 image 裝好 playwright 後再測 |

### 7. 規格（OpenSpec）

套件 README：「本快照不含 OpenSpec，本體專用的 OpenSpec 管理不能保證運作；外部目標專案仍依原規則處理 OpenSpec 骨架」。

| skill | 用途 | 外部相依 | 路由提及 | 層級 |
|---|---|---|---|---|
| `openspec-propose` | 產出 proposal、design、specs、tasks | openspec CLI | 1 | B（需 CLI，目標專案可能可用） |
| `openspec-explore` | 探索、討論模式 | openspec | 1 | D |
| `openspec-apply-change` | 實作 tasks | openspec CLI | 0 | B |
| `openspec-archive-change` | 封存變更 | openspec CLI | 0 | B |
| `openspec-backfill` | 回填規格 | openspec | 2 | B |
| `openspec-compliance-check` | 檢查實作是否符合規格 | openspec | 2 | B |
| `openspec-gap-audit` | 程式碼與 spec 落差 | openspec | 1 | B |
| `sa-openspec-mapper` | SA HTML 原型轉 OpenSpec | openspec | 0 | B |
| `workflow-sync` | push 前 OpenSpec 健檢、WORKFLOW.html | DesignVault 本體 | 2 | **C** |

### 8. 研究與決策

| skill | 用途 | 外部相依 | 路由提及 | 層級 | 案例方向／check |
|---|---|---|---|---|---|
| `evidence-gathering` | 單輪、有界的證據蒐集 | 無 | 2 | **A** | 給問題與一個專案；check：有沒有遵守 stop condition（工具呼叫數）、是否標記 unknown |
| `knowledge-loop` | 開放式多輪研究 | 網路搜尋 | 2 | B | 主觀評分 |
| `grilling` | 逐題深度訪談 | 真人回答 | 0 | **D** | 需要模擬使用者 |
| `grill-me` | grilling 的手動入口 | 真人回答 | 0 | **D** | 同上 |
| `to-questionnaire` | 把決策轉成問卷 | 真人回答 | 0 | D | 只訪談兩題，可以用 `answers.md` 腳本化 |

### 9. 文件與報告

| skill | 用途 | 外部相依 | 路由提及 | 層級 | 案例方向／check |
|---|---|---|---|---|---|
| `ux-docs` | 由設計 artifacts 產出 UX 文件 | 無 | 3 | A | fixture 放設計 artifacts；主觀評分 |
| `closing-report` | 結案報告草稿 | 無 | 2 | A | 同上 |
| `writing-for-agents` | 改寫給 agent 讀的文件 | 無 | 0 | **A** | 給一份寫得不好的 SKILL.md；主觀評分＋長度 |
| `usability-testing` | 易用性測試全流程 | 真實受測者 | 0 | D | 只能測「規劃」階段的產出 |
| `design-review-report` | la-design 審核結果轉 HTML | 由 la-design 呼叫 | 0 | E | — |

### 10. 調度與基礎設施

| skill | 用途 | 層級 | 說明 |
|---|---|---|---|
| `dola` | 主調度入口 | E | 受測對象本身 |
| `dola-lite` | 低成本初判 | E | 可另外比較 dola 與 dola-lite |
| `designvault-constraints` | 專案約束、技術棧、token | E | dola 每次啟動都會讀 |
| `agent-dispatch-center` | 設計審查多視角對照 | E | 由 la-design 使用 |
| `collab` | 多代理協作（Claude／Codex／Gemini） | B | 需要 Codex、Gemini CLI |

### 11. 套件與團隊維運

| skill | 用途 | 層級 | 說明 |
|---|---|---|---|
| `extract-to-lcpack` | 封裝 LC-AI-Pack | C | 依賴 LC-AI-Pack 工具鏈 |
| `memory-scar-tissue` | 整理 scar memory | C | 快照不含 memory |
| `quick-tunnel` | Cloudflare 臨時公開網址 | **X** | 會把容器服務暴露到公網，不測 |

## 統計

| 層級 | 數量 | skill |
|---|---|---|
| A／A+ | 27 | a11y-landmarks、color-scale、tailwind-arbitrary-values、defensive-design、design-rules、design-system-foundations、icon-generator（SVG 模式）、admin-html-generator-kit、page-generator、project-scan、vue-development、primevue、primevue-theme-inspector、primevue-preset-create、primevue-preset-update、primevue-improve-checklist、code-review、test-strategy、ponytail、repo-hygiene、gate-friction-review、evidence-gathering、ux-docs、closing-report、writing-for-agents、a11y（程式碼修復部分）、rwd-mobile-first-auditor（靜態部分） |
| B | 16 | a11y-website-audit、figma-audit／extract／token-sync、primevue-lookup、vite-storybook-setup、playwright-cli、openspec-*（6 個）、sa-openspec-mapper、knowledge-loop、collab |
| C | 3 | workflow-sync、extract-to-lcpack、memory-scar-tissue |
| D | 5 | grilling、grill-me、to-questionnaire、usability-testing、openspec-explore |
| E | 5 | dola、dola-lite、designvault-constraints、agent-dispatch-center、design-review-report |
| X | 2 | figma-team-member-audit、quick-tunnel |

a11y、icon-generator、rwd-mobile-first-auditor 橫跨兩層，分類時歸在 A。

## 建議的試跑案例

從 A 層挑 check 最客觀、fixture 最好做的五個：

1. **`a11y-landmarks`**：解析 HTML 就能判斷，路由提及 1。
2. **`code-review`**：埋入 bug 算召回率，是業界常見的評測方式。
3. **`color-scale`**：輸出可以用數學驗證。
4. **`tailwind-arbitrary-values`**：有明確的對與錯，路由提及 0，剛好用來驗證路由。
5. **`defensive-design`**：埋入缺陷算召回率。

這五個同時涵蓋「路由提及多」與「路由提及 0」，可以順便驗證發現 2。
