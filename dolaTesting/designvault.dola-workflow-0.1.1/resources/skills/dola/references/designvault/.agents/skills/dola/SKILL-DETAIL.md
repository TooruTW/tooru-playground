# Dola 執行細節

**Last Updated:** 2026-10-22

## 權威來源

- 角色邊界：`.github/agents/dola.agent.md`
- 層級與 handoff：`.github/agents/HIERARCHY.md`
- 路由摘要：`.github/agents/dola/ROUTING-CONTRACT.md`
- 回呼判讀：`.github/agents/dola/CALLBACK-MATRIX.md`
- 跨平台續接：`.github/agents/dola/RESUME-CONTRACT.md`

本檔只定義各平台如何執行同一份契約，不複製路由規則。

## 執行迴圈

```text
route -> dispatch -> wait -> callback -> route
                                  |
                         done / ask-user / fail
```

長跑代表持續執行這個迴圈；平台可在等待期間顯示進度，但不得把「已選路由」當成完成。每輪只做一個決策，該決策的下一步可以是一組互不相依的並行派發；同一份狀態由「不寫同一檔案或 artifact」的判準承接，判準見 `.github/agents/dola/ROUTING-CONTRACT.md`「並行派發與終態判定」。所有已派發 worker（含背景 worker）回報終態前不得宣告 `done`。

## Worker payload

使用平台原生 agent、subagent、thread 或 task 能力時，傳入以下最小內容：

```yaml
role_file: .github/agents/<agent>.agent.md
request: <目前任務>
context: <必要 artifact、限制與上一輪 callback>
return_to: dola
```

Worker 必須完整讀取 `role_file`，依角色契約工作，並回傳 `.github/agents/HIERARCHY.md` 定義的標準 callback。平台工具名稱不同不影響契約。

## 降級與續接

- 有原生派發能力：實際建立 worker，等待或恢復該工作，再處理 callback。
- 無原生派發能力：Dola 在目前對話內讀取同一個 `role_file` 並執行，標記 `execution: inline-fallback`。
- 有 active artifact：先依 `RESUME-CONTRACT.md` 判定 `continue`、`repair` 或 `restart`；不可靜默重做已完成工作。
- 平台中斷：保留現有 artifact 與最後 callback；恢復時從未完成的唯一下一步繼續。

## 成功與失敗

- 成功：callback 導向收工，必要 artifact 與驗證已完成，回傳 `done`。
- 需要決策：缺少會改變結果的使用者選擇，回傳 `ask-user` 與單一問題。
- 失敗：重試或安全降級仍無法執行，回傳 `fail` 與診斷，不得假裝已派發。

診斷格式：

```yaml
status: fail
stage: route | dispatch | wait | callback | resume
agent: <agent-or-none>
error: <可操作的原因>
recovery: <已嘗試或建議的唯一下一步>
```

## 由上而下除錯

1. 確認平台入口有載入 `.agents/skills/dola/SKILL.md`。
2. 確認選定的 `role_file` 存在且 worker 已讀取。
3. 確認 callback 格式符合 `HIERARCHY.md`。
4. 確認 `CALLBACK-MATRIX.md` 產生唯一下一步。
5. 有 artifact 時，確認 `RESUME-CONTRACT.md` 的續接判定。

## 0/1 驗收矩陣

| 項目 | 1 | 0 |
| --- | --- | --- |
| 入口 | 載入 canonical skill | 使用平台自有路由副本 |
| 派發 | 實際 worker 或明示 inline fallback | 只宣告 agent 名稱 |
| 長跑 | 等待所有已派發 worker（含背景 worker）的 callback 並續跑 | 第一輪路由後停止，或背景 worker 未回報就收工 |
| 收工 | `done` / `ask-user` / `fail` | 無明確終態 |
| 續接 | 從 active artifact 的下一步恢復 | 靜默重做或覆蓋 |
