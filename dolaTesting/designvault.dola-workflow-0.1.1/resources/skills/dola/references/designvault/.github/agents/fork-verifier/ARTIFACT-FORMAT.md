# Validation Artifact 格式

每次 fork-verifier 執行完畢後，無論通過與否，SHALL 寫入：

**路徑**：`output/validation-history/<timestamp>-<change-id>.json`

**格式**：

```json
{
  "change-id": "<id>",
  "timestamp": "<ISO 8601>",
  "status": "pass | fail",
  "checks": [
    {
      "name": "a11y | performance | compatibility | security",
      "result": "pass | fail",
      "issues": []
    }
  ]
}
```

> `issues` 陣列在通過時為空陣列，發現問題時填入問題清單。
