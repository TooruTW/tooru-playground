# code-review — 程式碼審查

PR 發出前，貼上程式碼讓 AI 掃安全、Bug、品質問題。

## 什麼時候用

要合併 PR 之前，或切版完成想找人審核之前。

## 給什麼材料

- git diff，或
- 直接貼上程式碼片段

## 在 Copilot 裡說什麼

```
請 review 這段程式碼
[貼上 git diff 或程式碼]
```

## 會拿到什麼

分級報告：🔴 嚴重問題 / 🟡 需要注意 / 🟢 改善建議。

---

## ✨ 功能

- 🤖 **Copilot 互動模式** — 在 VS Code Chat 中即時 review 代碼
- 🔄 **CI/CD 自動化** — PR 自動生成 review 報告
- 📊 **結構化報告** — 嚴重問題 / 需要注意 / 改善建議 三層分類
- 🌍 **繁體中文** — 完整繁體中文報告
- 📋 **可複製** — 輕鬆複製到其他專案使用
- 🎯 **可自訂** — 調整 review 嚴格程度

---

## 📖 使用指南

### 方式 A：Copilot Chat（最簡單）

```
在 VS Code Copilot Chat 中：
"幫我 review 這個 PR"
[貼上 git diff]

↓ 系統自動載入 code-review Skill ↓

📄 自動生成 review 報告
```

**優勢**：即時互動、無需配置 CI/CD

### 方式 B：CI/CD 自動化（最省力）

```
PR 建立 / 更新
  ↓
GitHub Actions 自動觸發
  ↓
生成 code-review-{YYYY-MM-DD}.md
  ↓
存檔、上傳 Artifact、或附加 PR Comment
```

**優勢**：完全自動、無需人工操作

### 方式 C：兩種都用（推薦）

- Copilot Chat 用於臨時 / 部分 review
- CI/CD 用於完整 / 正式 review

---

## 📂 檔案結構

```
skills/code-review/
├── README.md                           ← 你正在讀
├── SKILL.md                            ← Copilot 提示詞
├── .meta.yaml                          ← 版本與相容性資訊
├── SETUP-FOR-OTHER-PROJECTS.md         ← 複製教程
├── templates/
│   └── report.md                       ← 報告格式範本
├── ci/
│   ├── code-review.yml                ← GitHub Actions workflow
│   └── runner.sh                      ← 執行 script
└── examples/
    └── sample-report.md               ← 範例報告
```

---

## 🚀 快速啟動

### 用 Copilot Chat

1. 打開 VS Code Copilot Chat
2. 問：「幫我 review 這個代碼」
3. 貼上 `git diff` 或 branch 名
4. 等待報告產出

### 用 CI/CD

1. 複製 `ci/` 檔案到你的 `.github/workflows/`
2. 編輯 `.github/workflows/code-review.yml` 中的觸發條件
3. Commit & Push
4. 下次 PR 會自動執行 review

👉 **[完整複製指南](./SETUP-FOR-OTHER-PROJECTS.md)**

---

## 📋 報告內容

每份 review 報告包含：

| 欄位        | 內容                             |
| ----------- | -------------------------------- |
| 📅 日期     | Report 生成日期                  |
| 📝 摘要     | 此 PR 的主要目的（2-3 句）       |
| 📊 變更清單 | 哪些檔案被改、新增/刪除行數      |
| 🔴 嚴重問題 | 安全漏洞、邏輯錯誤、crash bugs   |
| 🟡 需要注意 | 邊界情況、性能問題、設計不一致   |
| 🟢 改善建議 | 可讀性、命名、重構建議（非強制） |
| ✨ 優點     | PR 做得好的地方                  |
| 🎯 結論     | 是否建議合併                     |

👉 **[看範例報告](./examples/sample-report.md)**

---

## 🔧 版本資訊

| 欄位                    | 值                    |
| ----------------------- | --------------------- |
| 版本                    | 1.0.0                 |
| 發布日期                | 2026-03-30            |
| Copilot 需求版本        | >= 2023-11            |
| GitHub Actions 需求版本 | >= 1.0                |
| 支援作業系統            | macOS, Linux, Windows |

---

## 📚 相關資源

- [複製到你的專案](./SETUP-FOR-OTHER-PROJECTS.md) — 詳細步驟
- [Skill 提示詞](./SKILL.md) — 技術細節
- [報告範本](./templates/report.md) — 格式說明
- [範例報告](./examples/sample-report.md) — 看看會長怎樣

---

## ⚡ 重點摘要

- ✅ 結合 Copilot + CI/CD，兩種方式都支援
- ✅ 報告清晰、actionable，分三層優先度
- ✅ 完全繁體中文
- ✅ 可複製、可自訂
- ⚠️ 報告由 AI 自動生成，人工驗證為最終依據

---

> **提示**：首次使用建議先看 [SETUP 教程](./SETUP-FOR-OTHER-PROJECTS.md)，然後在 Copilot Chat 中試試看 ✨
