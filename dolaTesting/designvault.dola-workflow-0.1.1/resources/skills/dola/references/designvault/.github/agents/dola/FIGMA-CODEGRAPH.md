# Dola 外部流程：Figma 與 CodeGraph

**Last Updated:** 2026-11-06

本檔只在 `dola` 命中相關意圖時讀取，避免每次主調度都載入低頻操作細節。

## Figma MCP 連線引導

Figma 連線走 `figma-console` MCP（Desktop Bridge，設定於使用者層級的平台專屬設定檔——見下方「適用範圍與環境前提」表格，不屬於本 repo 管理範圍）。偵測到使用者意圖為「連接 Figma」，或使用者貼上 `https://www.figma.com/...` 連結時：

- 若 `mcp__figma-console__*` 工具可用，直接呼叫（例如 `figma_get_selection`、`figma_execute`）讀取文件或節點，不需額外委派或啟動任何本機服務；不呼叫 `figma_get_file_data`（吃 REST 額度，見下方「額度分流」）
- 以下兩條依序判斷，命中即停：
  1. 使用者要把畫面中重複的結構抽成元件、建元件時，用 [HANDOFF-TEMPLATES.md](./HANDOFF-TEMPLATES.md) 的「Design - Figma Extract」派給 `la-design`，只帶 `target` 與 `confirmed`，流程與確認點以 `figma-extract-design-system` 為準。使用者確認審查清單、確認稽核回呼的 `toExtract` 要建哪些，或看過新元件截圖同意套回後，用同一模板派發並把確認內容放進 `confirmed`；同意套回時註明元件已建好並附節點 ID
  2. 使用者要稽核 Figma 既有元件（detach、元件或圖層命名、是否符合設計系統、該用元件卻沒用）時，用「Design - Figma Audit」派給 `la-design`。任務內容只帶 `target`、`applyFixes`、`extraDimensions`，檢查項目以 `figma-audit-design-system` 為準，不在派工時自行列出或擴大；Tokens、無障礙等面向只在使用者明確要求時放進 `extraDimensions`
- 判斷不出使用者要 Figma 稽核還是截圖審查時（例如有 Figma 連線、沒有截圖、只說「審查設計稿」），改用「Design - Review」模板並刪掉 `mode` 一行，交由 la-design 依「模式判斷」先問使用者，dola 不自行猜測
- 若工具不可用，提示使用者確認 Figma 桌面版是否開啟、Desktop Bridge 是否顯示 Connected

### 適用範圍與環境前提

`setup-figma-console-mcp.js` 會自動偵測並同時寫入以下三種設定檔（哪個存在就寫哪個，互不影響）：

| 平台 | 設定檔 | 格式 |
| --- | --- | --- |
| Claude Code（CLI、桌面 app、VS Code extension 共用） | `~/.claude.json`（或 `$CLAUDE_CONFIG_DIR/.claude.json`） | JSON |
| Claude Desktop（消費端聊天應用，非 Claude Code） | `claude_desktop_config.json`（macOS: `~/Library/Application Support/Claude/`；Windows: `%APPDATA%\Claude\`；Linux: `~/.config/Claude/`） | JSON |
| Codex（CLI、App、VS Code extension 三者共用同一份） | `~/.codex/config.toml`（或 `$CODEX_HOME/config.toml`） | TOML，`[mcp_servers.figma-console]` |

偵測邏輯：Claude Code 一律嘗試寫入；Claude Desktop／Codex 只在對應設定目錄已存在時才寫入（代表該 app 已安裝過），不會在從未裝過的機器上憑空生出空設定資料夾。「重啟才生效」對三者皆成立，各自重啟各自的 app／CLI 即可，不必連動重啟其他工具。

**與官方 Figma MCP 互斥**：三個平台都刻意只留 `figma-console`（第三方 Desktop Bridge）一套。寫入前腳本會檢查同一份設定檔裡是否已有官方 Figma MCP 的慣例 key（JSON 是 `mcpServers.figma`，Codex TOML 是 `[mcp_servers.figma]`）——有的話**只印出提醒，不自動刪除**：這個 key 判準只看名稱，可能誤判到使用者自己配置的同名 server，自動刪除又沒有備份、不可逆，改成交由使用者自己確認後手動移除。

**已知限制，不在本次範圍內解**：
- 這支腳本對 `~/.claude.json` 的鎖只排除它自己的多個實例，鎖不住 Claude Code 本體——若在 Claude Code session 裡執行這支腳本來設定它自己的 `~/.claude.json`，該 session 之後若也回寫這份設定檔，有小機率蓋掉剛寫入的 `figma-console` 條目。建議寫完後盡快重啟該 session，不要在同一個 session 裡跑很久再重啟。
- token 以參數方式傳入時，如 `<script> <token>`，會留在 shell history（bash/zsh 的 history 檔、Windows PSReadLine 的 history 檔）；三支腳本都支援改用環境變數 `FIGMA_ACCESS_TOKEN` 傳入，暴露面較小但不是完全消除（`VAR=x cmd` 這種寫法多數 shell 預設仍會記錄）。介意的話設定完可以去 Figma 網頁重新產生一顆新 token 讓舊的失效。

本節仍有以下平台前提，不成立時必須明講、不得沿用：

- 以上三者之外的其他平台（例如 Gemini CLI 或未來新增的 MCP client）不在腳本涵蓋範圍內，其設定路徑與機制本檔不做假設，應改為引導使用者依該平台自身的 MCP 設定方式處理，不得直接照抄本節路徑。
- **`mcp__figma-console__*` 是 Claude Code 的 MCP 工具命名慣例**（`mcp__<server>__<tool>`）。其他平台的 MCP client 可能以不同前綴曝露同一組工具；判斷「工具是否可用」時應以實際可呼叫的工具清單為準，不得只因名稱前綴不符就回報不可用。
- **無 bash／檔案寫入能力時**（唯讀模式、web 版、或工具權限被拒），不得嘗試執行下方的設定腳本後宣稱完成。應直接告知使用者目前環境無法代為設定，改為逐步口頭引導使用者自行執行，並說明每一步的預期結果。

避免呼叫官方 remote MCP（`mcp.figma.com`，本 repo 與使用者常用設定檔皆已確認無殘留設定）。

## 額度分流：哪些工具吃 REST 額度

**不是所有 `figma-console` 工具都受 Desktop Bridge 保護**，選錯工具在免費版會直接撞 429。依 `figma-console-mcp` 原始碼實測分類：

| 用途 | 走 Bridge（零 REST 消耗） | 走 REST（吃 Tier 1 額度） |
| --- | --- | --- |
| 任意讀取節點樹與樣式 | `figma_execute`（可跑任意 Plugin API JS） | — |
| 元件結構 + token 名稱 | `figma_get_component_for_development_deep`（無限深度） | `figma_get_component_for_development`（僅 depth 4） |
| 視覺參考圖 | `figma_capture_screenshot`（走 `exportAsync`） | `figma_get_component_image` |
| 設計師標注規格 | `figma_get_annotations` | — |
| 變體 → CSS 偽類對映 | `figma_analyze_component_set` | — |
| 整份文件概覽 | 無替代，改用 `figma_execute` 自行走訪 | `figma_get_file_data`（原始碼註明 no Desktop Bridge alternative） |

硬規則：

- 切版與設計稿讀取一律以 `figma_execute` 為主力，不呼叫 `figma_get_file_data`
- 需要圖片時先用 `figma_capture_screenshot`；`figma_get_component_image` 每張圖會吃 **2 次** Tier 1 額度（先 `getNodes` 判型再 `getImages`），且不支援批次多 nodeId，免費版四五張就會 429
- 真正要輸出production 圖片素材時，請使用者在 Figma 桌面版手動 Export 到本機，AI 再讀本機檔案；不要用 REST 硬抓
- Figma Starter 方案 Tier 1 額度為 10 次/分（Dev/Full 席位）；View/Collab 席位只有 6 次/月，遇到後者要先告知使用者這是方案限制，非技巧可解

**首次設定（每人各自一次）：**

Figma 沒有 API 可以無中生有一顆 token，也沒有 CLI 能操作桌面版選單，以下步驟 1、4 必須手動做；步驟 2、3（寫入 MCP 設定、解壓 plugin）與 OpenCLI 安裝檢查已收斂進一支腳本：

**Mac／Windows 使用者**：Node.js、Figma 桌面版本身還沒裝的話，兩個平台都有對應的一鍵引導腳本，邏輯完全對稱（偵測缺什麼裝什麼，裝完自動接上下面的 `setup-figma-console-mcp.js`，等於把步驟 2 也包進去了）：

| 平台 | 指令 | 補齊工具用的套件管理器 |
| --- | --- | --- |
| Mac | `bash .github/agents/dola/scripts/bootstrap-mac.sh <token>` | Homebrew（沒有的話先裝 Homebrew 本身） |
| Windows | `powershell -File .github/agents/dola/scripts/bootstrap-windows.ps1 <token>` | winget（Windows 10/11 內建 App Installer；極舊系統缺 winget 時腳本會直接停下並指引去 Microsoft Store 補裝） |

兩者都只在使用者自己終端機執行時才會動作：Mac 版裝 Homebrew 會提示輸入 macOS 密碼；Windows 版用 winget 免密碼但需要系統已有 App Installer。若 Node.js／Figma 桌面版已經裝好，兩邊都可以直接跳到步驟 2。裝完 Node.js 後兩邊都會在同一個 session 裡直接重讀 PATH 接著跑完剩下的步驟，不需要關掉終端機重開——只有極少數情況（例如系統層 PATH 寫入尚未落地）才會退回「請重開終端機再重跑一次」。

1. Figma 網頁版 → Settings → Security → Personal access tokens → 產生自己的 token（不可共用他人 token；名稱建議用 `figma-console-mcp` 之外的專屬名稱，避免跟別人或別台機器已存在的同名 token 搞混）
2. 執行 `node .github/agents/dola/scripts/setup-figma-console-mcp.js <token>`（如果已經跑過上面對應平台的 bootstrap 腳本帶 token，這一步已經做過，不用重跑）：
   - 檢查／安裝 OpenCLI（見下方「用 OpenCLI 帶使用者拿 token」）
   - 自動偵測這台機器上裝了哪些平台（見上方「適用範圍與環境前提」表格），把 `figma-console` MCP server 條目寫進每一個偵測到的設定檔——Claude Code 一定寫，Claude Desktop／Codex 只在偵測到已安裝時才寫，未偵測到的會印出「略過」，不當作錯誤
   - 優先全域安裝固定版本 `figma-console-mcp@1.40.9` 並用 Node 直接執行來解壓 plugin；全域安裝失敗時才退回固定版本的 `npx`，寫入 `~/.figma-console-mcp/plugin/`（已存在則跳過；全機共用一份，與寫進了哪些平台無關）
   - **改完設定一定要重啟對應的 app／CLI 才會生效**，同一個 session 讀不到剛寫入的設定；腳本執行完會列出這次實際寫入了哪些平台，只需重啟那幾個
3. Figma 桌面版 → Plugins → Development → Import plugin from manifest → 選 `~/.figma-console-mcp/plugin/manifest.json`，import 後執行一次（全機只需做一次，與使用哪個 AI 工具無關）

**用 OpenCLI 帶使用者拿 token（AI 執行時）：**

- 使用者說「你直接處理」時，可用 `opencli` 開一個 owned session 導向 `https://www.figma.com/settings`（`opencli browser <session> open <url>`），找 Security 分頁的「Generate new token」按鈕，逐步 fill 名稱、選 scope、送出——但**絕對不要用任何指令（`find --text`、`state`、`extract`、`eval`、`screenshot`）把產生後顯示的 token 明文讀進自己的 context**；一次性顯示的 secret 讀進對話等同洩漏，讀到就要當作該 token 已失效處理。讓使用者自己複製貼上。
- `opencli` 的 Browser Bridge 是**逐個 Chrome profile 各自安裝**的擴充套件（`chromewebstore.google.com/detail/opencli/ildkmabpimmkaediidaifkhjpohdnifk`）；`opencli profile list` 只會列出已裝擴充套件的 profile。使用者若在非預設 profile 登入 Figma，必須先在那個 profile 也裝一次擴充套件，`opencli --profile <alias> browser ...` 才能操作到正確的分頁。
- 帳號的 Security 頁除了 Personal access tokens，還有一段「已授權的第三方 App」（OAuth 連結，例如 v0.dev、Maze），兩者的 Revoke 按鈕會混在同一個 ref 清單裡；動手撤銷前務必用不含 secret 的關鍵字（token 名稱、App 網域、Expires/Used 文字）重新核對一次清單，避免頁面重新渲染後 ref 錯位、誤撤銷不相關項目。

**Port 衝突（常見卡點）：**

- 外掛只掃描固定的 `9223–9232`（寫死在外掛程式碼，不可改），`figma-console-mcp` 預設搶 9223；若使用者機器上還有其他工具固定佔用 9223（例如 `ask-bridge`／`chrome-devtools-mcp` 常駐的 headless Chrome，`--remote-debugging-port=9223` 寫死在編譯檔裡、無 flag 可改），外掛會連到那個不相關的服務、卡在「Looking for...」永遠連不上，點 Try again 也沒用
- `setup-figma-console-mcp.js` 已內建偵測：每寫入一個平台前都掃 9223–9232 找一個真正空、且這次執行還沒配過的 port，寫入 `FIGMA_WS_PORT` 環境變數（9223 空的話就不特別設定）；同一次執行若同時寫入多個平台（例如 Claude Code + Codex），彼此會拿到不同 port，讓所有工具能同時跑，不必每次互相關閉
- 腳本會自動診斷佔用者：9223 被佔走時，警告訊息會直接印出佔用的程序名稱與 pid（Mac/Linux 用 `lsof`、Windows 用 `netstat`+`tasklist`，指令加了 3 秒逾時避免卡住整個寫入流程；任何一步失敗就靜默略過、不影響主流程）；若 9223–9232 整段都被佔滿，錯誤訊息會直接附上一行對應平台的診斷指令（Mac/Linux 是 `lsof`，Windows 是 `Get-NetTCPConnection`）讓使用者自己一次查完整個範圍，不會為了列出十個 port 各自的佔用者而拖慢這條本來就要失敗的路徑
- 重跑腳本前不需要手動關閉其他工具，腳本會自動避開

**Port 衝突的第三類根因：figma-console-mcp 自己的殘留 instance（多 session 下是常態，不是例外）**

上面兩類（其他工具固定佔用、外掛沒開）之外，還有一類是「同一台機器上多個 terminal session 各自跑過 figma-console-mcp，其中某個 session 結束時沒有把它啟動的 node process 一併清掉」——這種殘留 instance 會繼續佔著 port，把後面新開的 session 擠到其他 port，甚至讓 plugin 連到已經沒有主人的舊 instance。人工用 `lsof` + `ps aux` 逐一比對 PID 血緣才能判斷哪個是孤兒既慢又容易看錯，改用：

```bash
node .github/agents/dola/scripts/cleanup-figma-console-mcp.js          # 唯讀，只列出掃描結果與孤兒判定
node .github/agents/dola/scripts/cleanup-figma-console-mcp.js --kill   # 對判定為孤兒的 instance（及其 npm exec parent）送 SIGTERM
```

判定依據是 process 血緣（figma-console-mcp 的 node process 是 `npm exec` 的子行程，`npm exec` 又是原始啟動它的 session 的子行程），不是存活時間長短——owner 那個 session 還活著就不會被清掉，即使帶 `--kill` 也一樣。血緣查詢失敗（逾時、權限不足）一律保守視為非孤兒，不列入可清理清單。詳見 `openspec/specs/figma-console-connection-policy/spec.md`。

**每次使用（每個 Figma session 都要）：**

- Desktop Bridge **不會**在 Figma 重啟後自動執行，每次重開 Figma App 或重開檔案都要手動去 Plugins 選單點一次執行
- 執行後外掛面板顯示 Connected，即開始監聽 port 9223–9232，AI 工具啟動時會自動接上
- Figma 平台每 1–3 分鐘會強制中止外掛 runtime，造成短暫斷線；外掛內建 watchdog 會自動偵測並重連，不需使用者介入
- 只有整個 Figma App 或檔案被關閉重開，才需要重新手動執行外掛

**連線驗證**：使用者回報 plugin 面板顯示「Connected」後，不要只憑這句話就當作已連線——先呼叫一次 `figma_get_selection`（走 Bridge、零 REST 消耗，見上方額度分流表）自行驗證。成功回傳才算真的接上；若逾時或報錯，即使面板顯示 Connected，也要照實告知使用者「工具呼叫不通，面板顯示可能是假象」。`figma_reconnect` 回報 plugin 未連線時，先跑一次 `node .github/agents/dola/scripts/cleanup-figma-console-mcp.js` 確認有沒有殘留 instance 佔住 port（見上方「Port 衝突的第三類根因」），排除後才請使用者在 Figma 裡重新執行一次 plugin——先查殘留 instance 再請使用者動作，能少一輪「重開了還是連不上」的往返。

驗證成功後，詢問使用者是否要掃描設計風格：

> 是否要掃描目前設計稿的風格規則？掃描後後續設計會自動遵循現有規則。

若同意，agent 執行（`mcp__figma-console__*`）：

- `figma_get_styles`
- `figma_get_variables`
- `figma_export_tokens`
- `figma_audit_design_system`
- `figma_get_design_system_summary`

將結果整理存入 session memory，作為後續設計任務的規則依據。

**Code Connect 元件對映：** 需要官方 remote MCP（`mcp.figma.com`）的 `add_code_connect_map` 工具，免費版 Figma 每月僅 6 次呼叫額度，不建議啟用——先跳過，待升級付費方案（Dev/Full 席位）後再評估。

## CodeGraph 首次安裝引導

偵測到 `.codegraph/` 目錄不存在或使用者提到「沒有安裝 CodeGraph」時，以一次性訊息提示，不中斷當前任務：

```text
🔍 此專案尚未建立 CodeGraph 索引（可減少約 35% token 消耗）。
安裝指引：https://github.com/colbymchenry/codegraph
要現在安裝嗎？[Y] 是 / [N] 稍後再說
```

- 選 `Y`：逐步引導安裝（CLI → init → `.mcp.json` → 重啟 VS Code）
- 選 `N` 或忽略：繼續原本任務，本次 session 靜默

> `.codegraph/` 確認已加入 `.gitignore` 再 push。
