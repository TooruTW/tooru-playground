---
name: lookup-primevue
description: PrimeVue v4 官方文件查詢 skill。回答任何涉及 PrimeVue 組件、API、props、events、slots、pt（Pass Through）、design tokens 的問題時觸發。強制先查官方文件，不得憑記憶回答。
---

# lookup-primevue

**核心原則**：所有 PrimeVue 相關問題，**必須先嘗試 fetch 官方文件**。不得在未嘗試 fetch 的情況下直接憑訓練記憶回答；fetch 失敗時，允許以訓練記憶回答，但必須在回答前明確聲明警告。尤其 v4 的 pt、design token、props 名稱與 v3 有重大差異，務必以文件為準。

---

## 文件 URL 規則

| 類型         | URL 格式                                         | 範例             |
| ------------ | ------------------------------------------------ | ---------------- |
| 組件         | `https://primevue.org/llms/components/{slug}.md` | `datatable.md`   |
| Guide / 頁面 | `https://primevue.org/llms/pages/{slug}.md`      | `passthrough.md` |

**slug** = 從下方對照表或 `llms.txt` 取得，為 URL 最後一段路徑。

---

## 執行流程

```
收到 PrimeVue 相關問題
    ↓
1. 識別問題涉及哪些組件 / Guide（可能多個）
    ↓
2. 先從上方 slug 對照表查找
    ├─ 找到 → 進入步驟 3
    └─ 找不到 → fetch https://primevue.org/llms/llms.txt 查詢
                    ├─ 找到 → 進入步驟 3
                    └─ 找不到 → 告知用戶此組件無 LLM 文件，提供官網連結
    ↓
3. fetch 所有相關文件（可並行）
    ├─ 成功 → 依據文件內容回答
    └─ 失敗 → 在回答前聲明：
              「⚠️ 未能成功取得官方文件，以下為以訓練記憶回答，請自行驗證」
```

---

## 重要 slug 對照（不直觀的）

| 組件名稱              | slug            |
| --------------------- | --------------- |
| DataTable             | `datatable`     |
| InputText             | `inputtext`     |
| InputMask             | `inputmask`     |
| InputOTP              | `inputotp`      |
| Menubar / Navbar      | `menubar`       |
| ToggleSwitch          | `toggleswitch`  |
| ToggleButton          | `togglebutton`  |
| Galleria              | `galleria`      |
| Pass Through (Guide)  | `passthrough`   |
| Tailwind CSS (Guide)  | `tailwind`      |
| Forms (Guide)         | `forms`         |
| Configuration (Guide) | `configuration` |
| Styled Mode (Guide)   | `styled`        |
| Unstyled Mode (Guide) | `unstyled`      |
| Icons (Guide)         | `icons`         |

完整清單見同目錄的 `llms.txt`。

---

## 禁止行為

- ❌ 不得在未 fetch 文件的情況下回答 props / events / slots / pt key 名稱
- ❌ 不得混用 PrimeVue v3 的 API（v4 有重大 breaking change）
- ❌ fetch 失敗時不得沉默繼續，必須聲明警告

---

## 參考資料

- 本地組件目錄（備查）：`.github/skills/primevue/lookup-primevue/llms.txt`
- 遠端索引：`https://primevue.org/llms/llms.txt`
- 官方文件：`https://primevue.org`
