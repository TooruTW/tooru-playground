# dola 評估環境

- **本機**：管理題目、check、harness、彙總報告（本資料夾，進 git）。
- **Docker**：實際執行 claude。每次執行開一個用完即丟的容器，只掛進該次的 `work/` 與 `config/`。
- **執行結果**：寫到 repo 外的 `testing/dola-eval-runs/`，不進 git。

完整設計（汙染來源、指標、範圍分層、待辦）見 [DESIGN.md](DESIGN.md)。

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
