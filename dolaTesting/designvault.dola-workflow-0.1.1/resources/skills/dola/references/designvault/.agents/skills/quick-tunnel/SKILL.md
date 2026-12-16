---
name: quick-tunnel
description: 快速產生 localhost 開發網站的臨時 HTTPS 對外預覽網址。使用者提到「臨時網址」「內網穿透」「Cloudflare Tunnel」「trycloudflare」「手機跨網路預覽」「讓同事看本機 Vite」「/quick-tunnel」時使用。優先採用免費的 Cloudflare Quick Tunnel，檢查服務埠、對外暴露風險與授權，必要時限制 Email 存取；提供網址、驗證與關閉方式。適用 Orca、Codex、Claude 與一般終端機工作流。
complexity: low
---

# Quick Tunnel｜本機臨時預覽網址

**Last Updated:** 2026-10-30

目標：以最少步驟讓外部裝置開啟本機網站；不建立正式部署、不修改防火牆、不新增專案依賴。

## Interface

**Type:** utility

**Inputs:**
- `port` (`integer`, optional): 要分享的本機 HTTP 埠；啟動腳本必須指定，省略時只偵測服務並停止，不會預設使用任何埠。
- `audience` (`string`, optional): `restricted`（指定 Email）或 `public`（持有網址者皆可存取）；未明確時不要自行假設可公開。
- `allowed_emails` (`string[]`, optional): 可預覽的 Email；`restricted` 模式必填。
- `preview_mode` (`string`, optional): `live-dev`（現有 Vite 開發站，最快）或 `built-preview`（編譯後的預覽，對外分享較安全）。
- `preview` (`boolean`, optional): 要求網頁倒數時使用 `--preview`，啟用僅綁定 loopback 的 HTTP 代理，不修改來源網站；保留原認證、Host 與 CSP。
- `watch_dir` (`string`, optional): 要求檔案變更自動刷新時，明確指定 `--watch-dir <目錄>` 並配合 `--preview`；只監看檔案屬性，目錄不會成為可下載服務。
- `duration_minutes` (`integer`, optional): 預設 60 分鐘，最多 1440 分鐘；重用現有 Tunnel 不會重設倒數。

**Outputs:**
- `preview_url` (`text`): 實際從執行中 `cloudflared` 輸出擷取的完整 HTTPS 網址；未啟動則不虛構網址。
- `target` (`text`): 本機來源 URL、使用埠、使用的預覽模式。
- `access` (`text`): 公開或 Email 白名單保護；不要列出任何存取憑證。
- `stop` (`text`): 如何停止本次 Tunnel，以及關閉後網址會失效。
- `expires` (`text`): 預計到期時間與剩餘分鐘數（以本機狀態為準）。

**Exit State:**
- `done`: 已取得可供測試的網址並回報存取範圍、停止方法。
- `blocked`: 安全性、授權、網路或可用工具不足；只回報可安全執行的指令。
- `partial`: 指令已產生，但無法驗證外部存取或仍需要使用者啟動。

**Preconditions:**
- 有權對外展示該服務及其中可存取的資料，且符合公司網路、資訊安全規定。
- 要啟動 Tunnel 時，當次對話已明確同意來源服務與對外存取範圍；不得沿用先前的概括同意。
- 可用終端機、Python 3 與 `cloudflared`；本機 HTTP 服務已啟動，或使用者授權啟動其既有預覽指令。

**需要：** 讀取專案設定、檢查本機 Port 與 HTTP 回應、執行終端機指令、讀取程序輸出；不需要修改遠端 Git 或專案永久設定。

### 首次使用前置檢查

使用者多半不是工程師，請用白話簡短回報。第一次使用或 Python 執行失敗時，先檢查 Python 3：Windows 用 `py -3 --version`（不要用 `python`／`python3` 偵測，可能是 Microsoft Store 替身）；macOS／Linux 用 `python3 --version`。缺少時先說明官方安裝方式並取得使用者同意才安裝（Windows：`winget install --id Python.Python.3.12 -e`；macOS：`brew install python`），不得自動安裝；Windows 剛安裝後須開新終端機才找得到。沒有 winget／brew 或安裝失敗就停止，以白話說明原因及手動安裝連結：https://www.python.org/downloads/、https://github.com/cloudflare/cloudflared/releases/latest；不要改用其他服務。cloudflared 依第 5 步處理。

## 快速流程

1. **辨識目標**：優先使用使用者指定或目前專案明確可辨識的服務埠；否則執行 `detect`（不建立 Tunnel）列出本機 HTTP 服務、程序名稱與網頁標題。只有一個合理候選時採用，多個無法判斷或沒有候選時詢問；不得猜測埠。只監聽 IPv6 `::1` 的服務，Tunnel 連 `127.0.0.1` 會失敗，需先用 `--host 127.0.0.1` 重啟該服務。
2. **公開前檢查**：確認是否為個人 Demo、可分享的 Mock，或公司／客戶內部系統。檢查是否有管理後台、正式資料、敏感 API、未授權內容、源碼暴露或內網代理。**公司內網服務沒有資安授權就停止，不得用 Tunnel 繞過限制。** 不開放正式環境或私人資料。
3. **存取範圍**：對同事展示優先建議 `restricted`；若未提供 Email，先詢問收件者。`public` 只有在使用者本次明確選擇、且資料安全檢查通過後使用。**開始建立對外連線前取得當次明確授權。**
4. **預覽模式**：個人 Mock / 已核准的即時開發展示可使用現有 `live-dev` 埠；對外評審優先 `built-preview`：在專案既有 build 成功後，用 `npm run preview -- --host 127.0.0.1 --port <空閒埠>` 啟動，避免分享 Vite dev server 可能提供的原始碼與開發端點。不要擅自覆寫正在使用的 `59099`。
5. **啟動 Cloudflare**：先確認 `cloudflared --version`，不存在時顯示對應系統的官方安裝方式（macOS：`brew install cloudflared`；Windows：`winget install --id Cloudflare.cloudflared -e`），安裝前取得同意。腳本在 Windows 會自行查 cloudflared 預設安裝路徑，剛安裝完不必重開終端機。依已確認的本機 HTTP 埠啟動受管理腳本 `scripts/tunnel.py`；日常流程不要直接執行未受管理的 `cloudflared tunnel --url`。
6. **驗證與回報**：從受管理腳本的真實輸出擷取 `https://...trycloudflare.com`，確認網址可連線；若啟用了 Email 驗證，應看到認證頁，不得因未登入而宣稱網站錯誤。回報來源、網址、Email 存取範圍、已驗證／未驗證、如何關閉。

### 自動到期與重用（預設）

在 **當次授權與安全檢查通過後**，使用本 Skill 的 `scripts/tunnel.py`；這是 Python 標準函式庫腳本，不安裝系統服務或第三方 Python 套件。監督程序在背景計時，**預設 60 分鐘後停止其啟動的 cloudflared**；關閉終端機或 Orca 對話不會取消倒數。同一台電腦一次管理一條 Tunnel，只有埠與存取名單完全相同才重用，**不會因重複執行自動延長**。

以下指令在 **本 Skill 目錄** 執行（依安裝位置找到含有本檔及 `scripts/` 的目錄）（macOS/Linux 使用 `python3`；Windows 將 `python3` 換成 `py -3`）：

```bash
# 偵測本機 HTTP 服務（唯讀，不建立連線）
python3 scripts/tunnel.py detect

# 指定 Email，建議優先使用
python3 scripts/tunnel.py start --port 59099 --allowed-mail teammate@example.com

# 僅對已明確授權的可公開 Demo 使用
python3 scripts/tunnel.py start --port 59099 --public

# 明確核准 public 後：網頁倒數 + 監看指定目錄並整頁刷新
python3 scripts/tunnel.py start --port 59099 --public --preview --watch-dir /absolute/path/to/site

# 狀態／剩餘時間（不需啟動另一條 Tunnel）
python3 scripts/tunnel.py status

# 持續顯示剩餘時間，每 10 秒更新；Ctrl+C 只停止顯示，不會停止 Tunnel
python3 scripts/tunnel.py watch

# 明確延長 30 分鐘／提前關閉
python3 scripts/tunnel.py extend --minutes 30
python3 scripts/tunnel.py stop
```

需要非預設有效期時可指定 `start --minutes 120`；一律先取得使用者同意，不得自動延長。腳本將程序 ID、網址、到期時間保存在使用者本機 `.cache/quick-tunnel/`；**不保存 Email OTP 或認證密鑰**。若 `status` 回報監督程序不見了但子程序可能仍存活，應人工確認並停止該 PID，不得直接覆蓋或猜測已關閉。電腦休眠期間不會進行倒數檢查，恢復後會依到期時間關閉；若作業系統強制終止監督程序，不保證能自動關閉遺留子程序。

既有以 `cloudflared tunnel --url ...` 手動建立的 Tunnel **不會被這個腳本接管**，需先到原終端機 `Ctrl+C` 或人工確認 PID 後關閉。

### Cloudflare Quick Tunnel（手動除錯；沒有自動到期）

無需 Cloudflare 帳號或自有網域；適合短暫測試，沒有可用性保證。

```bash
# 公開：只有明確核准 public 時使用
cloudflared tunnel --url http://127.0.0.1:59099

# 限制特定 Email：需要 cloudflared 支援 --allowed-mail 的版本
cloudflared tunnel --url http://127.0.0.1:59099 --allowed-mail colleague@example.com

# 多人時可重複 --allowed-mail
cloudflared tunnel --url http://127.0.0.1:59099 --allowed-mail a@example.com --allowed-mail b@example.com
```

Email 保護使用瀏覽器一次性驗證碼；不可把它當作服務端權限控制的替代品。若 CLI 不認得 `--allowed-mail`，先更新 `cloudflared`；不可默默退回 `public`。

### 網頁倒數與檔案變更自動刷新

要求頁面倒數時使用 `--preview`；要求來源檔案變更刷新時再加 `--watch-dir <明確的來源目錄>`（PowerShell 路徑含空白時加引號）。這會讓同一條已授權 Tunnel 指向本機 loopback HTTP 代理，僅轉送原先選定的來源埠，沒有額外公開埠；不修改網站程式碼、CSP、認證、Vite 設定或防火牆。未加 `--preview` 時保持原有直接連線模式。

- 小型倒數位於右下角，以受管理 session 的實際 `expires_at` 與伺服器時間計算，每秒更新；每 2 秒重新同步，`extend --minutes 30` 會反映在已開啟的頁面。顯示本地時區到期時間；失去同步時明確顯示未同步、暫停倒數與刷新，session 已到期／停止則顯示終態。休眠及監督程序被強制終止的限制同上。
- 指定的來源目錄每秒掃描檔名、大小及修改時間；新增、修改、刪除時，客戶端下次輪詢會整頁刷新（通常 1–3 秒），未儲存的表單可能遺失。不傳回檔名、路徑、Email 或本機狀態全文；不提供檔案下載。排除 `.git`、`node_modules`、`__pycache__`、`.cache`、`.venv`、符號連結與 Windows reparse point；超過 10000 檔或監看失敗會停用刷新並顯示原因。保留大小及修改時間完全不變的內容改寫無法偵測。
- `built-preview` 只會送出既有建置結果；監看原始碼只能觸發刷新，不會自動 build。應監看實際由伺服器提供的輸出目錄，並自行使用原專案既有 build 流程；不得假稱原始碼立即生效。
- 代理只支援一般 HTTP；**WebSocket／HMR、SSE 與 chunked 上傳不支援**，會明確回應 501 並記錄降級。上傳限 2 MiB。需要既有 HMR 時，停用 `--preview`，使用原專案 `live-dev` 伺服器；此時沒有本工具的網頁倒數或檔案監看刷新。HMR 經 Tunnel 是否可用仍須實測，不自動開其他埠或改永久設定。
- 只在成功的 UTF-8／ASCII HTML（最多 2 MiB、含完整 body）加入同源腳本；有 CSP header（含 report-only）或 CSP meta、壓縮、附件、其他編碼、錯誤／認證／重新導向回應時保留原樣，倒數與刷新不可用。**不移除 CSP、不複用 nonce、不繞過網站登入或 host 檢查。** Cookie／Authorization 與原 Host 轉送，重新導向不代替用戶追蹤；非 HTML 不改寫。
- 缺少注入條件時，`status` 會顯示最近降級訊息；完整訊息在本機 `.cache/quick-tunnel/session.log`。瀏覽器停用 JavaScript、Service Worker／快取攔截、頁面樣式覆蓋等也可能阻擋功能；必須用實際目標網站驗證，不可隱藏不支援。來源不可連線時回應 502。
- 同埠重用也要求 preview／watch-dir 設定完全相同，不會重設有效期；更換模式需先停止。停止或到期會連同本次代理關閉。沒有 Tunnel 授權時只執行本地測試，不建立對外 Tunnel。

### 本地驗收與除錯

在 repository root 執行 `PYTHONUTF8=1 python -m unittest discover -s .agents/skills/quick-tunnel/tests -v`；Windows PowerShell 先設定 `$env:PYTHONUTF8='1'`。瀏覽器驗收需現有 Node.js、Playwright 與瀏覽器，另設 `$env:QT_BROWSER_TEST='1'`；要使用已安裝 Chrome 可設 `$env:QT_BROWSER_CHANNEL='chrome'`，不自動安裝。封裝後使用對應 Skill 的 `tests/` 路徑；瀏覽器測試從已具有 Playwright 的專案根目錄執行。

驗收條件（0/1）：倒數隨真實到期時間與 extend 同步；檔案變更刷新且原始網站檔案不被工具修改；CSP／401／壓縮回應不改寫；到期／停止關閉代理與 Tunnel；未指定 port 不啟動、未指定存取範圍拒絕啟動。遇問題先定位 `start → supervisor → proxy → browser`：啟動失敗看 session.log；頁面沒倒數看 CSP／HTML／JavaScript；內容不變看 watch-dir／build 是否更新，再看瀏覽器輪詢。無法安全處理就停止並明確回報原因與下一步，不自動退回 public。

### Vite 顯示「This host is not allowed」

不要設定 `server.allowedHosts: true`，也不要直接允許整個 `.trycloudflare.com`。取出本次**實際產生的 hostname**，僅允許該單一主機名稱；可在重新啟動 Vite 時使用臨時環境變數，避免永久修改共用設定。start 成功後腳本會印出帶本次 hostname 的提示行，可直接照用。

macOS / Linux 範例：

```bash
__VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS=actual-subdomain.trycloudflare.com npm run dev -- --host 127.0.0.1 --port 59099
```

Windows PowerShell 範例：

```powershell
$env:__VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS = 'actual-subdomain.trycloudflare.com'
npm run dev -- --host 127.0.0.1 --port 59099
```

`actual-subdomain.trycloudflare.com` 只是示意，必須換成本次 Tunnel 真正取得的 hostname。若改用 `vite preview`，依目前 Vite 版本的 `preview.allowedHosts` 設定同樣僅允許確切 hostname。若手機開得了頁面卻無法取得 API 資料，檢查前端是否把 API 寫成手機的 `localhost`，不得自動把內網 API 一併公開。

## 停止與替代

- **受管理模式**：執行 `python3 scripts/tunnel.py stop`，或等待預設 60 分鐘到期；`status` 可確認狀態。關閉終端機或按 `Ctrl+C` 不會關閉背景監督的 Tunnel。
- **舊版手動模式**：回到原終端機按 `Ctrl+C`。僅停止你確認屬於該 Tunnel 的 `cloudflared` 程序。
- 不承諾網址永久有效，也不保存公開 URL 為固定專案設定。Cloudflare Quick Tunnel 不支援 SSE，正式上線請改走正式部署方案。
- 如無法使用 Cloudflare，先告知第三方服務的資料外送風險，取得同意後才考慮 `npx localtunnel --port <port>`；`ngrok http <port>` 通常需要登入／token。不要自動改用較不受控的服務。

## 參考

- Cloudflare Quick Tunnels：https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/
- Cloudflare Email protection：https://developers.cloudflare.com/changelog/post/2026-10-02-protected-quick-tunnels/
- Vite allowedHosts：https://vite.dev/config/server-options/
