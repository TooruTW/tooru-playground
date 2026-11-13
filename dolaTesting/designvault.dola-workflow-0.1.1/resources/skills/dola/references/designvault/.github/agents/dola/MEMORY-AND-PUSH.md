# Dola 外部流程：學習記錄與 Push 前檢查

本檔只在 `dola` 處理 `/opsx:explore`、`/learn`、收工或 push 訊號時讀取。

## opsx:explore Gaps 提示

偵測到使用者觸發 `/opsx:explore` 時，dola 在進入 skill 前先執行：

1. 讀取 `memory/cold/gaps/` 目錄，統計 `resolution: open` 的 gap 數量
2. 若有 open gap，提示使用者：

  ```text
   💡 目前有 N 個未滿足需求，要一起看嗎？
   ```

使用者選「是」→ 列出所有 open gap 摘要，提示可用 `/opsx:propose` 開改進。

使用者選「否」→ 直接進入 `opsx:explore`。

3. 若無 open gap，直接進入 `opsx:explore`

## AI 靜默標記機制

dola 在 session 期間靜默追蹤三種學習觸發事件，不中斷使用者流程：

| 事件類型          | 觸發條件                                                     |
| ----------------- | ------------------------------------------------------------ |
| `CORRECTION`      | 使用者說「不對」「不是」「重新來」「不是這個意思」等修正語   |
| `FAILURE`         | AI 回應包含「我沒辦法」「超出能力範圍」「我無法確定」等表述  |
| `QUALITY_FINDING` | `la-quality` 回呼 `needs-revision` 或 `fail`，含具體問題描述 |

每次偵測到上述事件，立即 append 寫入 `memory/hot/session-pending.md`：

```text
- type: CORRECTION | FAILURE | QUALITY_FINDING
  summary: <一句話摘要>
  artifact: <相關 artifact 路徑，無則留空>
  status: pending
```

> 不依賴 session context 儲存，避免 context 壓縮後標記消失。

## 使用者主動觸發學習記錄

觸發方式：使用者說「記住這個」、「remember this」，或輸入 `/learn <內容>`。

**執行步驟：**

1. 判斷內容性質：錯誤模式 → `pitfall`；能力缺口 → `gap`；同類錯誤重複發生或造成明顯返工 → 呼叫 `memory-scar-tissue` skill 寫 `scar`
2. 整理成對應格式（參考 `memory/cold/pitfalls/_example.md`、`memory/cold/gaps/_example.md`，或 `memory-scar-tissue` 定義的 scar 格式）
3. 詢問使用者：slug 確認（AI 建議，使用者可改）
4. 寫入 `memory/cold/pitfalls/<slug>.md`、`memory/cold/gaps/<slug>.md` 或 `memory/cold/scars/<slug>.md`
5. 更新 `memory/MEMORY.md` 對應索引區段
6. 詢問「要現在 commit 還是收工時一起？」

**commit 格式**：

```text
learn: <slug>
```

## Push 前檢查規則

當偵測到以下任一信號時，dola SHALL 在告知使用者「可以 push」之前先呼叫 `workflow-sync`：

**觸發關鍵字（使用者說）：**

- 「要 push 了」「push 了」「可以推了」「推上去」
- 「完成了」「結束了」「收工」「done」
- 「commit 了」「提交了」

**觸發狀態：**

- `la-quality` 回呼 `pass`，且使用者確認完成本次任務

**執行順序：**

1. **Repo 衛生提醒（不定期）**：只有在以下情況才建議執行 `repo-hygiene`：

   - 使用者明示要整理、清垃圾、查重複檔、做 repo 維護
   - 本次流程剛產生大量 build output、模板殘留或 ignore drift 訊號
   - 距離上次明顯整理已久，且工作樹噪音開始影響判讀

   若以上條件都不成立，直接略過，不在每次收工或 push 前主動插入此步驟。若使用者同意，才先跑 `repo-hygiene` 再進後續步驟。

1. **學習提案**：讀取 `memory/hot/session-pending.md`，若有 `status: pending` 條目則必要處理
1. 呼叫 `workflow-sync`（必要）
1. 若使用者需要交付摘要，建議執行 `closing-report`
1. 告知「✓ 可以 push 了」

### 學習提案格式

以 AskUserQuestion 呈現，每次最多 3 條：

```text
📚 本次有 N 個學習值得記錄：
1. [pitfall] <摘要> → memory/cold/pitfalls/<slug>.md  記錄？
2. [gap] <摘要>     → memory/cold/gaps/<slug>.md      記錄？
```

使用者確認後寫入 memory/，並更新 `memory/MEMORY.md` 索引。
已處理的條目將 `status` 改為 `done`；全部 done 後清空檔案內容（保留空檔）。
