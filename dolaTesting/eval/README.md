# dola 評估環境

- **本機**：管理題目、check、harness、彙總報告（本資料夾，進 git）。
- **Docker**：實際執行 claude。每次執行開一個用完即丟的容器，只掛進該次的 `work/` 與 `config/`。
- **執行結果**：寫到 repo 外的 `testing/dola-eval-runs/`，不進 git。

第一次使用請先看 [MANUAL.md](MANUAL.md)（使用說明書）。完整設計（汙染來源、指標、範圍分層、待辦）見 [DESIGN.md](DESIGN.md)。各案例的題目與比較原則見 [CASES.md](CASES.md)。

## 一次性設定：實驗用 token

容器裡無法互動登入，改用長效 OAuth token。這組 token 跟你平常的登入互相獨立，不影響本機的 Claude Code。

### 1. 取得

開一個**獨立的** PowerShell 視窗。不要在 Claude Code 對話裡用 `!` 執行，否則 token 會留在對話紀錄裡。

```powershell
claude setup-token
```

- 會開瀏覽器，用你的 Claude 帳號授權。
- 授權後終端機會印出一串 token（`sk-ant-oat...`），**只會顯示這一次**，馬上複製。
- 有效期約一年，用量算在你目前的訂閱額度裡。
- 如果出錯（例如組織停用了這個功能），改用 `ANTHROPIC_API_KEY`，按量計費。

### 2. 存起來

**方式 A（較簡單）**：在 `eval/` 建一個 `.env`，內容一行：

```
CLAUDE_CODE_OAUTH_TOKEN=sk-ant-oat...
```

`.env` 已被 `.gitignore` 忽略。harness 只從這個檔案讀這個名稱（也接受 `DOLA_EVAL_OAUTH_TOKEN`），不會拿到你目前 session 的同名環境變數。

**方式 B**：存成 Windows 使用者環境變數，做法如下。

存成 Windows 使用者環境變數。實際位置在登錄檔 `HKCU\Environment`，只有你的帳號讀得到。

```powershell
[Environment]::SetEnvironmentVariable('DOLA_EVAL_OAUTH_TOKEN', '<貼上 token>', 'User')
```

- 存完之後清掉這個 PowerShell 視窗的指令紀錄：

  ```powershell
  Clear-History
  Remove-Item (Get-PSReadLineOption).HistorySavePath
  ```

  > 注意：第二行會刪掉整份 PSReadLine 歷史，不只這一筆。
- **重開** Claude Code／Orca 終端，新的環境變數才讀得到。

### 3. 確認（不印出內容）

```powershell
if ($env:DOLA_EVAL_OAUTH_TOKEN) { "已設定，長度 $($env:DOLA_EVAL_OAUTH_TOKEN.Length)" } else { "未設定" }
```

### token 怎麼流動

```
HKCU\Environment ──► 本機 harness 讀 DOLA_EVAL_OAUTH_TOKEN
                       └─► docker run -e CLAUDE_CODE_OAUTH_TOKEN=…（只存在容器的環境變數）
```

- 不寫進 image、Dockerfile、掛載的資料夾或任何檔案。
- 不進 git，也不貼進對話。
- 換掉 token：重跑步驟 1、2 覆蓋即可。
- 外洩時：到 claude.ai 帳號設定撤銷舊的授權（確切位置以帳號頁面為準），再重跑步驟 1、2。
- 刪除：`[Environment]::SetEnvironmentVariable('DOLA_EVAL_OAUTH_TOKEN', $null, 'User')`

## 一次性設定：Docker

1. 啟動 Docker Desktop（Linux containers 模式）。
2. 確認：`docker info --format '{{.OSType}}'` 要回 `linux`。
3. 建置 image（在 `eval/` 底下執行；tag 要跟 `docker/Dockerfile` 裡的 claude 版本一致）：

   ```powershell
   docker build -t dola-eval:2.1.325 docker
   ```

## 執行

以下指令都在 `eval/` 底下執行。

```powershell
npm install                                   # 第一次：裝 check.js 用的 cheerio
node harness/probe.mjs                        # 隔離檢查，全部 PASS 才往下
node harness/run.mjs _smoke dola --keep       # 冒煙測試；--keep 會保留容器方便檢查
node harness/run.mjs a11y-landmarks-01 all       # 兩組交錯執行（正式實驗用這個）；次數預設取 case.json 的 reps
node harness/run.mjs a11y-landmarks-01 dola 1    # 只跑某一組 1 次（除錯用）
node harness/report.mjs a11y-landmarks-01         # 彙總兩組；用目前的 check.js 重新評分
node harness/report.mjs a11y-landmarks-01 --since 2026-11-16T02:00Z   # 只算某個時間之後的執行
node harness/judge.mjs a11y-landmarks-01 --since 2026-11-16T02:36Z --dry-run   # 盲評：只產生評審會看到的 prompt，先檢查有沒有洩漏組別
node harness/judge.mjs a11y-landmarks-01 --since 2026-11-16T02:36Z             # 盲評：兩組成品兩兩比較，結果寫到 <runs>/<case>/judge.md
```

- 額度用完時，run.mjs 會暫停並印出補跑指令；那次執行標記作廢，report 不計。
- 盲評需要案例資料夾裡有 `rubric.md`（評分重點，從使用者角度寫，不照抄 skill 規則）。`case.json` 的 `judge.exclude` 可以排除不屬於成品的資料夾；`judge.model` 可以換評審模型（預設 `claude-opus-5-5`，跟執行任務的模型不同）。
- 指定多個組別（`all` 或 `baseline,dola`）時，每一回合每組各跑一次，組別順序隨機。整批跑完一組再跑另一組，時段差異會只落在某一組。
- baseline 的 `arm.json` 設了 `answersUpfront`：題目後面直接附上 `answers.md`，跟 dola 組拿到一樣的資訊。2026-11-17 之前的 baseline 執行沒有附，彙總時要用 `--since` 排除。

- 結果寫在 `testing/dola-eval-runs/<case>/<arm>/<時間戳>/`：`work/`（改完的檔案）、`transcript.jsonl`、`result.json`。
- 執行中想看進度：`Get-Content <runDir>\transcript.jsonl -Wait`。
- 用 `--keep` 保留的容器，進去看：`docker exec -it <名稱> bash`；看完刪掉：`docker rm -f <名稱>`。
