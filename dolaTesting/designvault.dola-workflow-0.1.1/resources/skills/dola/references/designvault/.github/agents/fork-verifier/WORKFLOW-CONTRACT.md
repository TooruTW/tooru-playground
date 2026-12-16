# fork-verifier 工作流程細節

## 啟動參數

由 dola 傳入：

```text
change-id: <change 識別碼>
artifact: <交付物路徑>
```

啟動後立即回傳：

```text
fork_started: <change-id>
```

`fork_started` 必須是啟動後的第一個輸出；dola 在 fork 呼叫的回傳中沒看到它時，回傳警告並建議手動執行 `la-quality`。

## 檢查項目

| 順序 | 類別 | 內容 |
| --- | --- | --- |
| 1 | a11y 完整掃描 | 呼叫 `a11y` skill，執行 WCAG 2.2 AA 完整掃描 |
| 2 | 效能評估 | 偵測明顯效能反模式 |
| 3 | 相容性檢查 | 確認語法與 API 在目標瀏覽器支援度 |
| 4 | 安全審查 | XSS、CSRF token、敏感資料暴露 |

## Silent on Pass（對使用者靜默，對 dola 回終態信號）

全部通過時：

- 對使用者不產生任何對話回饋（Silent on Pass 只限使用者端）
- 僅寫入 validation artifact
- 向 dola 回傳終態信號；dola 只用它判定背景 worker 已結束，不轉述給使用者

通過時的終態信號格式：

```text
status: pass
artifact: <validation artifact 路徑>
next-hint: verify_done
source: verifier
change-id: <id>
```

每次啟動恰有一個 `fork_started` 與一個終態信號（通過回上列格式，發現問題回下列問題清單）。沒有終態信號代表 verifier 尚未完成，不代表通過。

發現問題時，回傳：

```text
status: needs-revision
next-hint: fix-code
source: verifier
change-id: <id>
issues:
  - category: <a11y | performance | compatibility | security>
    severity: <critical | warning>
    description: <問題描述>
    location: <檔案路徑或元素>
```

## Validation Artifact

完整格式與路徑規則見 [ARTIFACT-FORMAT.md](./ARTIFACT-FORMAT.md)，每次執行後必須寫入。
