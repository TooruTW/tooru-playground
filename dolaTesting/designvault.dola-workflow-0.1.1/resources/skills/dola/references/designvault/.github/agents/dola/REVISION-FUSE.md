# 修訂熔斷規則

dola 追蹤每個任務（以 `artifact` 為 key）的修訂次數 `revision_count`。此計數落地於 artifact 本身，不只存在於 session 記憶中——見 [RESUME-CONTRACT.md](./RESUME-CONTRACT.md) 的最低欄位定義。

## 計數規則

- 每次路由 `needs-revision → fix-code` 或 `needs-revision → fix-design` 時，該 artifact 的 `revision_count` +1，並同步寫回 artifact
- 任務回呼 `pass` 或使用者手動結束時，重置為 0
- 跨 session 或跨平台續接時，由 artifact 讀入計數，**不歸零**；重啟 session 不是繞過熔斷的路徑

本熔斷與補問預算、執行預算各自獨立計數，不互相扣抵（見 [ROUTING-CONTRACT.md](./ROUTING-CONTRACT.md) 的「執行預算」）。

## 熔斷條件

`revision_count >= 2` 時觸發熔斷。

## 熔斷行為

停止退回 agent，強制 `ask-user`，輸出：

```
⚠️ 修訂已達 2 次，問題尚未解決
任務：{artifact}
最後問題：{last quality finding}
請選擇：[1] 手動處理  [2] 調整設計規格  [3] 跳過此項目
```

使用者選擇 [1] 或 [2] 後，重置該任務的 `revision_count`，並依選擇繼續流程；選擇 [3] 跳過此項目視為放棄，dola 對該 artifact 回報 `status: fail` 並停止，通知使用者。
