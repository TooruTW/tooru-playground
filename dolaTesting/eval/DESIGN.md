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

### 容器設計決定（2026-11-16）

| 項目 | 決定 | 理由 |
|---|---|---|
| image | `docker/Dockerfile`：node:22-slim（Debian Linux）＋ git、python3；claude CLI 寫死 `2.1.325`，關閉自動更新；以 `node` 使用者執行 | 版本固定才能比較；用 root 執行時 claude 會拒絕 bypassPermissions |
| 生命週期 | 一次執行開一個容器，待命後每一輪用 `docker exec` 執行，結束後刪除 | `--resume` 多輪自然可用，各次執行彼此獨立 |
| 掛載 | 只掛 `work/`、`config/`；`check.js`、`golden/`、`answers.md` 不進容器 | 避免 agent 看到答案 |
| 評分 | 在主機上跑 `check.js` 讀 `work/` | check 不必進容器，沿用主機的 node_modules |
| token | `-e CLAUDE_CODE_OAUTH_TOKEN`，不寫值，由 harness 的環境變數帶入 | token 不出現在指令列或任何檔案 |
| 網路 | 開放；WebFetch／WebSearch 呼叫次數記成指標 | 跟真實使用情況一致，兩組條件相同 |
| model | `case.json` 寫死完整 ID，不用別名 | 跨週比較或補跑時結果才能直接比 |
| 發問偵測 | 規則判斷：這一輪正常結束但 `work/` 跟基準點完全相同，就送出 `answers.md`，最多 `maxUserReplies` 次 | 原本還要求「最後訊息有問號」，2026-11-16 實測 dola 用「可以直接回覆 1、1、1」收尾而漏判，改為只看有沒有動手 |
| 資源限制 | `--memory 4g --cpus 2 --pids-limit 512 --cap-drop ALL --security-opt no-new-privileges` | 防止失控程序拖垮主機 |

已知限制：容器是 Linux，套件中少數 Windows 專用內容（`bootstrap-windows.ps1`，以及 playwright-cli、quick-tunnel 等的 PowerShell 說明）可能失敗。這些大多屬於 B／C／X 層，不在第一批範圍。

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

## 評分的公平性（2026-11-17）

### 要回答的問題

「用 dola」是否比「直接寫 prompt」好。只量測，不修改 dola：路由沒命中等問題照實算進 dola 的成績。

### 原則

1. **skill 帶進來的知識算是 dola 的價值**：使用者沒提、但真實情境中該做的事，dola 做到了就該得分。判斷標準是「對真實的成品有沒有用」，而不是「是不是 skill 規定的」。只是 DesignVault 內部寫法的項目（例如 id 叫 `u` 還是 `top`）放慣例層，不算品質。
2. **check 不能只獎勵 skill 知道的事**：如果 check 照 skill 的規則清單設計，baseline 自己做到的改善就拿不到分，量到的會變成「dola 符不符合 dola」。每個案例都要有一個**不參考 skill 內容**的評分方式。
3. **兩組拿到的資訊要一樣**：dola 發問時收到的 `answers.md`，baseline 也要拿到，否則資訊量不同。dola 多花的發問輪次照樣算進它的成本。
4. **差距要能說出來源**：報告不只寫通過率，還要寫差距來自哪幾個檢查項、那幾項是不是 skill 帶來的。

### 哪些做法可以套到所有案例

| 做法 | 範圍 |
|---|---|
| baseline 也收到 `answers.md` 的內容 | 通用，改在 harness |
| 兩組交錯執行，不要整批跑完一組再跑另一組 | 通用，改在 harness |
| 每組 8～10 次 | 通用 |
| 盲評：去掉組別後讓另一個模型比較兩份成品，每個案例只寫一份 `rubric.md` | 通用，任何 skill 都能用 |
| 客觀的通用檢查（例如 a11y 用 axe-core、color-scale 算對比度、Vue 看 build 和測試） | 依領域而定；做得到就加，盲評是沒有客觀標準時的退路 |

### 由來：a11y-landmarks-01 第一批 5×2

- 通過率 baseline 0/5、dola 3/5，**差距完全來自 R8**（網站導覽頁要有快速鍵說明）。其他規範項兩組全部通過。
- R8 出自 `a11y-landmarks/SKILL-DETAIL.md` 的「如有 Sitemap 頁，插入說明段落」。dola 讀到 skill 的 3 次都通過，沒讀到的 2 次和 baseline 一樣失敗。
- 結論：R8 是台灣政府網站常見的做法，屬於真實需求，所以留在規範層，算 dola 的價值（原則 1）。但 baseline 自己加的 `viewport`、`aria-current`、快速鍵提示文字都沒計分，check 有偏向（原則 2）。
- `catalog.md` 寫「baseline 組則一次拿到同樣的資訊」，harness 卻沒這樣做（原則 3）。
- 隔離環境（model、CLI 版本、MCP、skill、plugin）兩組一致，沒有問題。
- 樣本數：3/5 對 0/5 用 Fisher 檢定，雙尾 p 約 0.17，還不顯著。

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
- [ ] 建置 image（README「一次性設定：Docker」步驟 3）
- [x] 寫 Dockerfile，harness 改成 Docker 版（2026-11-16）
- [x] 建 `arms/baseline`、`arms/dola` 的 `arm.json` 與 `settings.json`
- [x] harness 支援多輪：偵測到 dola 發問就用 `--resume` 送出 `answers.md`；已拿掉 `--no-session-persistence`
- [x] 做 `_smoke` 案例（check 已用空 fixture 與正解驗證）
- [ ] 在容器內跑 `probe.mjs`，五項全部通過
- [ ] 跑 `_smoke` 兩組，確認多輪、指標、評分整條流程
- [x] harness：baseline 的題目後面附上 `answers.md`（`arm.json` 的 `answersUpfront`）；兩組交錯執行（`run.mjs <case> all`）（2026-11-17，已用 `_smoke` 驗證）
- [x] 盲評：`harness/judge.mjs`，每個案例一份 `rubric.md`（2026-11-17）
  - 兩組各自打亂後一對一配對；每對評兩次、A／B 對調，兩次一致才算勝，否則平手
  - 評審只看相對 fixture 的 diff，不看 transcript；diff 標頭換成相對路徑，dola／DesignVault／SKILL 字樣遮蔽並記錄次數
- [ ] 報告加一欄：組間差距來自哪些檢查項

> harness 中不需要 Docker 的部分（建立執行資料夾、發問偵測、transcript 解析與多輪加總）已用假資料測過；跟 Docker 和 claude 實際互動的部分尚未執行過。
