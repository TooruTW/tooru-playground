---
name: lookup-primevue
description: PrimeVue v4 官方文件查詢 skill。回答任何涉及 PrimeVue 組件、API、props、events、slots、pt（Pass Through）、design tokens 的問題時觸發。強制先查官方文件，不得憑記憶回答。
caller: primevue-assistant
---

# lookup-primevue

> 完整 slug 對照表、執行流程、禁止行為見 [SKILL-DETAIL.md](./SKILL-DETAIL.md)，**執行前必須先讀取**。

**核心原則**：所有 PrimeVue 相關問題，**必須先嘗試 fetch 官方文件**，不得在未嘗試 fetch 的情況下直接憑訓練記憶回答。fetch 失敗時允許以記憶回答，但必須明確聲明警告。

## 輸入契約

- `query`：使用者要查詢的組件、API、props、events、slots、pt 或 token 問題

## 輸出契約

- 官方文件內容摘要 + 來源 URL
- 降級行為：fetch 失敗時改用訓練記憶回答，並在回答開頭明確標註「未能查證官方文件」

## 文件 URL 規則

- 組件：`https://primevue.org/llms/components/{slug}.md`
- Guide/頁面：`https://primevue.org/llms/pages/{slug}.md`
- 完整清單：`https://primevue.org/llms/llms.txt`（slug 找不到時 fetch 此索引）

## 禁止行為

- ❌ 未 fetch 就回答 props/events/slots/pt key 名稱
- ❌ 混用 PrimeVue v3 的 API
- ❌ fetch 失敗時沉默繼續，必須聲明警告

## 驗收條件

- 0/1：回答前是否已嘗試 fetch 官方文件
- 0/1：fetch 失敗時是否明確聲明警告
- 0/1：是否未混用 PrimeVue v3 API
