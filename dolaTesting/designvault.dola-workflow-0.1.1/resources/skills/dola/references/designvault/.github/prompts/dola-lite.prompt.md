# /dola-lite

**Last Updated:** 2026-07-08

低成本需求初判入口。此 prompt 只是 adapter，不維護完整規則。

## 使用方式

```text
/dola-lite 我想做一個標案後台會員管理 demo，但需求還不完整
```

## 執行順序

1. 讀取 `.github/AI-MANIFEST.md`。
2. 讀取 `.github/agents/dola-lite.agent.md`。
3. 依 `dola-lite` 的輸出契約產出 Design Triage Packet。
4. 若需要正式路由，交給 `dola`。

## 禁止

- 不在本 prompt 內重複定義完整 AI 行為規則。
- 不在本 prompt 內重複定義 agent hierarchy。
- 不直接產出 HTML、程式碼或設計審查報告。
