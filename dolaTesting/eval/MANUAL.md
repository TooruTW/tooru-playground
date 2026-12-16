# dola 評估工具使用說明書

這套工具回答一個問題：**一般人「用 dola」有沒有比「直接寫 prompt」好？**

做法是同一個題目讓兩組 AI 各做很多次，再比較成品：

- **baseline**：什麼都不裝，直接給題目。
- **dola**：裝好 dola，用 `/dola ` 加上題目。

工具只量測，不修改 dola 或它的子 skill。

---

## 1. 開始之前（只做一次）

| 項目 | 怎麼確認 | 沒有的話 |
|---|---|---|
| Docker Desktop（Linux 模式） | `docker info --format '{{.OSType}}'` 回 `linux` | 啟動 Docker Desktop |
| 評估用的 image | `docker image ls dola-eval` 看得到 `2.1.325` | 在 `eval/` 執行 `docker build -t dola-eval:2.1.325 docker` |
| 實驗用 token | `eval/.env` 檔案存在 | 照 [README.md](README.md) 的「實驗用 token」取得並存好 |
| 套件 | `eval/node_modules` 存在 | 在 `eval/` 執行 `npm install` |

> token 只放在 `eval/.env`，不要貼進對話，也不要在 Claude Code 裡用 `!` 執行 `claude setup-token`。

---

## 2. 兩個指令

在 Claude Code 裡（工作目錄是 `playground/`）輸入：

### `/dola-eval-new <子 skill 名稱>`：建立測試案例

例：`/dola-eval-new primevue lookup-primevue`

AI 會依序做：

1. 讀懂這個子 skill 會讓成品多做到什麼。
2. 設計題目（新手口吻）、補充說明、起始專案和標準答案。
3. 寫自動檢查程式 `check.js`，並驗證：標準答案要全過、起始專案要不過、每一種常見錯誤都只觸發對應的檢查項。
4. 寫盲評重點 `rubric.md`，在 [CASES.md](CASES.md) 加一節說明。

**不會**真的執行實驗，所以不花額度。過程中 AI 可能會問你要不要繼續、check 怎麼寫等問題。

### `/dola-eval-run <案例 id> [次數]`：執行測試

例：`/dola-eval-run primevue-lookup-01`、`/dola-eval-run a11y-landmarks-01 5`

AI 會依序做：

1. 檢查 Docker、image、token 都在，告訴你大約要花多少額度。
2. 跑隔離檢查（probe），全部通過才往下。
3. 兩組交錯各跑 N 次（沒給次數就用案例設定的次數）。
4. 彙總分數（report）和盲評（judge）。
5. 向你摘要結果、抽查盲評理由是否屬實，更新 CASES.md，問你要不要 commit。

**會花訂閱額度**。參考值（每次佔 5 小時額度）：baseline 約 0.6%、dola 約 1.6%。各跑 10 次約 22%。

---

## 3. 看懂結果

結果摘要會寫在 [CASES.md](CASES.md) 該案例的「目前結果」。原始資料在 repo 外的 `testing/dola-eval-runs/<案例>/`。

| 指標 | 意思 | 怎麼解讀 |
|---|---|---|
| check 通過 | 規範層全部過的次數 | 兩組差距大才有意義；兩組都是 0 或都是滿分，就看不出差別 |
| 規範層分數 | 真實成品該做到的事（功能、沒改壞、沒用棄用 API） | 算品質 |
| 慣例層分數 | DesignVault 自己的寫法 | 只看 skill 的知識有沒有帶進成品，**不算品質** |
| 盲評 | 另一個模型比較兩份成品，不知道哪份來自哪組；A／B 對調評兩次，一致才算勝 | 勝負以外，記得看理由是不是實質差異（例如縮排就只是外觀） |
| 讀到受測 skill | dola 有幾次真的讀到這個子 skill 的內容 | 0 次代表量到的是「dola 沒路由到」，不是這個 skill 的價值 |
| 耗時／token | 成本 | dola 發問的那一輪也算 |

判斷時要一起看：品質有沒有差（check、盲評）、差距從哪來（哪個檢查項、是不是 skill 帶來的）、代價多少（token、時間）。

---

## 4. 常見問題

**背景執行時看不到進度？**
run 和 judge 會放背景跑，跑完 AI 才會收到通知。想自己看進度：

```powershell
# 看最新一次執行的資料夾
Get-ChildItem ..\..\..\dola-eval-runs\<案例>\*\ | Sort-Object LastWriteTime | Select-Object -Last 3
# 即時看某一次的對話紀錄
Get-Content <那一次的資料夾>\transcript.jsonl -Wait
# 看有哪些容器正在跑
docker ps
```

**額度用完了怎麼辦？**
執行會自動停下，那一次標記作廢、不計分。AI 會告訴你額度重置時間和補跑指令，重置後照指令補跑即可。

**可以只跑一組，或只跑一次試試看嗎？**
可以，直接在 `eval/` 下指令：`node harness/run.mjs <案例> dola 1`。正式比較請用 `/dola-eval-run`，兩組才會交錯執行、條件一致。

**改了 check.js，舊的執行要重跑嗎？**
不用。report 每次都用目前的 check.js 重新評分所有成品。

**哪些 skill 可以測？**
看 [catalog.md](catalog.md)。A／A+ 層（只要 node、git）可以直接測；其他層需要額外環境，先討論。

---

## 5. 相關文件

| 文件 | 內容 |
|---|---|
| [CASES.md](CASES.md) | 每個案例的題目、比較原則、目前結果 |
| [README.md](README.md) | 環境設定細節、harness 指令完整用法 |
| [DESIGN.md](DESIGN.md) | 設計理由：汙染來源、公平性原則、指標定義 |
| [catalog.md](catalog.md) | dola 子 skill 清單與可測層級 |
