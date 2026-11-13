# dola 評估：環境設計

**目標**：比較每個 DesignVault 子 skill 在「有裝 dola」與「沒裝 dola」兩種情況下，同一個任務的完成品質、token 用量、耗時與失敗次數。

## 整體步驟

| 步驟 | 內容 | 狀態 |
|---|---|---|
| 1 | 建置隔離的執行環境（本文件） | 設計完成；Docker 版尚未實作 |
| 2 | 理解 skill：盤點全部子 skill 的領域、相依與可測程度，寫成 [catalog.md](catalog.md) | 完成（2026-11-13） |
| 3 | 依 skill 設計實驗案例：fixture、題目、check、rubric | 進行中：[a11y-landmarks-01](cases/a11y-landmarks-01/README.md) 完成，check 已驗證 |
| 4 | 試跑 1～2 個案例，驗證指標與流程 | 未開始 |
| 5 | 全量執行並彙總報告 | 未開始 |

## 要比較的對象

套件只宣告**一個** skill：`dola`。約 60 個子 skill 都放在 `references/designvault/.agents/skills/`，本身不會被安裝，要靠 dola 讀完 AI-MANIFEST、HIERARCHY 等文件後再路由過去。所以每個案例要回答兩個問題：

1. **路由**：dola 有沒有讀到對的子 skill？由 transcript 中 Read 了哪個 `SKILL.md` 判斷。
2. **效果**：跟沒裝相比，結果有沒有比較好？

### 組別（arm）

| 組別 | 安裝內容 | 觸發方式 |
|---|---|---|
| `baseline` | 無 | 直接給題目 |
| `dola` | 整個 dola skill | `/dola` ＋ 題目 |

**不做「只裝單一子 skill」的組別。** dola 是給不熟 AI 的人用的，他們裝好 dola 就直接用，不會自己挑子 skill。所以要回答的問題是「裝 dola」和「什麼都不裝」的差別。題目和回答 dola 提問的內容，也都用新手的口吻寫。

## 架構：本機管理，Docker 執行

```
本機（repo：dolaTesting/eval/，進 git）
├─ 題目、fixture、check、rubric
├─ harness：建立每次執行的資料夾 → docker run → 跑 check → 寫 result.json
└─ 彙總報告
        │  每次執行
        ▼
Docker 容器（用完即丟）
├─ image：node、git、claude CLI（之後視需要加 playwright）
├─ 掛載：/work（該次 fixture 複本）、/config（該次設定目錄）
└─ 環境變數：CLAUDE_CODE_OAUTH_TOKEN（只在執行時帶入）
        │
        ▼
執行結果（repo 外：testing/dola-eval-runs/，不進 git）
```

### 為什麼用 Docker 而不只靠本機程序隔離

以 bypassPermissions 執行時，agent 可以讀寫主機上任何檔案。本機方案擋不住：

- agent 主動讀 `C:\Users\tooru.wu\.claude\CLAUDE.md` 或其他專案，讓對照組被汙染。
- agent 誤改或誤刪主機檔案。

容器只看得到掛進去的資料夾，image 固定也讓結果可以重現。

## 汙染來源與對策

以下是 2026-11-13 在本機實測的結果。

| 汙染來源 | 只靠旗標（`--setting-sources project --strict-mcp-config`） | 對策 |
|---|---|---|
| 全域 skill（ponytail、orca-*、wi-test-* 等） | 擋得掉 | 獨立設定目錄 |
| 全域 plugin（mattpocock、pstack 等） | 擋得掉 | 獨立設定目錄 |
| 全域 MCP（figma-console 等） | 擋得掉 | `--strict-mcp-config` + 空的 `--mcp-config` |
| 全域 `CLAUDE.md`、`rules/` | **擋不掉**（實測模型讀得到 Orca 指示） | 獨立設定目錄（`CLAUDE_CONFIG_DIR`） |
| auto-memory | 依專案路徑分開，但會留在主機上 | 每次執行用全新的設定目錄 |
| 父 session 的環境變數（`CLAUDE_CODE_PLUGIN_DIRS`、`ORCA_*` 等） | 會繼承 | 啟動時清掉所有 `CLAUDE*`、`ORCA*`、`ANTHROPIC*` |
| 上層目錄的 CLAUDE.md、git repo | 放在 playground 內會被讀到 | 執行區放在 repo 外；容器內只有 `/work` |
| 上一次執行留下的檔案 | 重複使用同一個資料夾就會殘留 | 每次從 fixture 重新複製 |
| 兩組互相看見 | 放在同一個上層資料夾就看得到 | 每次執行一個獨立容器 |
| agent 主動讀主機檔案 | 擋不掉 | Docker |

內建 skill（`code-review`、`simplify`、`dataviz` 等）在兩組都存在，條件相同，不視為汙染。

### 隔離檢查（`harness/probe.mjs`）

每批實驗前先跑，任何一項失敗就不開始：

1. 能啟動並登入。
2. `init` 事件中沒有任何 MCP server。
3. 額外 skill 恰好等於該組應有的（baseline 為空，dola 組只有 `dola`）。
4. 只有內建 plugin。
5. 問模型「上下文是否提到 Orca、ponytail、pstack、TFS」，答案必須是 NO。

## 每次執行的資料夾

```
dola-eval-runs/<case>/<arm>/<時間戳>/
├─ work/              fixture 複本；先 git commit 成基準點，事後用 git diff 看改了什麼
├─ config/            全新設定目錄；dola 組在 config/skills/dola 放入 skill
├─ transcript.jsonl   完整的 stream-json 輸出
├─ stderr.txt
└─ result.json        指標與檢查結果
```

dola 裝在設定目錄（使用者層級），不放在 `work/.claude/`，這樣兩組的 `work/` 內容完全相同。

## 指標

都從 transcript 自動解析，不靠 agent 自述。

| 指標 | 來源 |
|---|---|
| 是否通過 | 案例的 `check.js`（客觀）＋ 盲評 rubric（主觀，評分者不知道結果來自哪一組） |
| token 用量 | result 事件的 `usage`（input、output、cache read／write） |
| 耗時 | `duration_ms` |
| 輪數 | `num_turns` |
| 失敗次數 | `tool_result` 中 `is_error: true` 的數量；以及是否逾時、是否以錯誤結束 |
| 路由 | 讀過哪些 `SKILL.md`、呼叫過哪些 Skill |
| 估算成本 | `total_cost_usd`：訂閱帳號下只是估算，比較時以 token 為主 |

每組每個案例至少跑 3～5 次，報告呈現平均值與分布。LLM 的結果變異大，只跑一次的差異不採計。

## 認證與執行限制

- 使用**訂閱 token**（`claude setup-token`），不付費走 API key。取得與保存步驟見 [README.md](README.md)。
- 用量跟日常的 Claude Code 共用額度，所以：
  - 預設並行數 1。
  - 遇到 rate limit 就等待後重試。
  - 整批實驗排在不使用 Claude 的時段。
- 模型固定，寫在各案例的 `case.json`。

## 範圍分層

| 層級 | 例子 | 處理方式 |
|---|---|---|
| 可離線測 | a11y、color-scale、code-review、vue-development、tailwind、page-generator、test-strategy | 優先做 |
| 需要外部工具 | figma-*、playwright-cli、quick-tunnel、primevue-theme-inspector | 之後再接；Figma 需要從容器連到主機的 Figma Desktop |
| DesignVault 本體專用 | openspec-*、workflow-sync、knowledge-loop、memory-scar-tissue、extract-to-lcpack | 套件 README 已說明不保證能用，只記錄「不可用」，不做比較 |

確切分類在步驟 2 的 `catalog.md` 確定。

## 待辦

- [ ] 取得 token 並存成 `DOLA_EVAL_OAUTH_TOKEN`（README 步驟 1～3）
- [ ] 啟動 Docker Desktop
- [ ] 寫 Dockerfile，把 `harness/lib.mjs` 的 `runClaude` 從本機程序改成 `docker run`
- [ ] 建 `arms/baseline`、`arms/dola` 的 `arm.json` 與 `settings.json`
- [ ] harness 支援多輪：dola 會先停下來確認目標（見 catalog.md 發現 1），偵測到提問時用 `--resume` 送出案例的 `answers.md`；同時拿掉 `--no-session-persistence`
- [ ] 做一個 `_smoke` 案例，驗證整條流程
- [ ] 在容器內跑 `probe.mjs`，五項全部通過

> 目前 `harness/` 的三支腳本是本機程序版，尚未實際執行過；case 格式、check、transcript 解析和隔離檢查可以沿用到 Docker 版。
