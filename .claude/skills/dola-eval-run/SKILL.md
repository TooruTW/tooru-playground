---
name: dola-eval-run
description: 執行一個 dola 評估案例：隔離檢查、兩組交錯執行、check 評分、盲評，最後摘要結果並更新 CASES.md。用法：/dola-eval-run <案例 id> [次數]
disable-model-invocation: true
---

# 執行 dola 評估案例

所有指令都在 `dolaTesting/eval/` 底下執行，指令細節見 `README.md`。結果寫在 repo 外的 `testing/dola-eval-runs/<案例>/`。

## 步驟

### 1. 確認可以跑

- 案例存在：`cases/<案例>/` 有 `case.json`、`task.md`、`check.js`、`rubric.md`。
- `docker info --format '{{.OSType}}'` 回 `linux`；`docker image ls dola-eval` 有 Dockerfile 裡寫的版本。沒有就照 README 建置。
- `eval/.env` 存在（只確認存在，不讀內容、不印出 token）。
- 次數：使用者有給就用，沒給就用 `case.json` 的 `reps`。告訴使用者大約會用掉多少額度（a11y-landmarks-01 每次 baseline 約 0.6%、dola 約 1.6% 的 5 小時額度），然後開始。

### 2. 執行

1. 記下開始時間（UTC，ISO 格式），後面當 `--since` 用，確保只統計這一批。
2. `node harness/probe.mjs`：全部 PASS 才往下，失敗就停下來回報。
3. `node harness/run.mjs <案例> all <次數>`：放背景執行，等完成通知。
   - exit code 2 代表額度用完：把它印出的補跑指令和重置時間告訴使用者，停在這裡。
4. `node harness/report.mjs <案例> --since <開始時間>`
5. `node harness/judge.mjs <案例> --since <開始時間>`：放背景執行，等完成通知。

### 3. 解讀結果

讀 `dola-eval-runs/<案例>/report.md` 與 `judge.md`，向使用者摘要：

- check 通過率、規範層／慣例層分數、盲評勝負、成本（耗時、token）。
- **差距來源**：兩組失敗次數不同的檢查項是哪幾項；這些項目是 skill 帶來的知識，還是別的原因。
- 路由：dola 有幾次讀到受測 skill；沒讀到的那幾次表現如何。
- 抽查 2 則盲評理由：對照該次執行的 `work/` 確認描述屬實，不屬實就說出來。
- 樣本數與限制，例如次數少、差距只來自單一項目。

### 4. 更新文件

把這一批的結果更新到 `CASES.md` 該案例的「目前結果」，註明日期和次數，然後問使用者要不要 commit。
