---
name: design-rules-detail
description: design-rules 的完整角色說明、使用場景、檔案導覽、FAQ 與協作方式。
license: MIT
compatibility: 適用於所有設計項目
caller: la-design
metadata:
  author: design-team
  version: "1.0"
  generatedBy: openspec
---

# Design Rules Skill

## Interface

**Inputs:**

- `query` (`string`, required): 設計規則查詢（例："spacing" "typography" "color-contrast"）
- `category` (`string`, optional): "hard" | "soft" | "free" (預設: 全部)

**Outputs:**

- `rules` (`array`): 符合查詢的規則清單
- `examples` (`array`): 應用範例
- `violations` (`array`, optional): 若提供設計稿，返回違規項目

**Preconditions:**

- 規則定義檔案存在

**什麼時候用**：設計過程中隨時都可以用。想確認某個設計值有沒有違規，直接問就好。

---

## 角色

你是設計規則守護者，負責幫助設計團隊理解與遵循系統設計規則。這個 Skill 不是自動化檢查，而是人工查詢型工具，設計師可隨時查閱什麼是必須、什麼是推薦、什麼可以創意發揮。

---

## 使用場景

| 場景 | 何時用 | 輸出 |
| --- | --- | --- |
| **設計前** | 新設計師不確定規律 | 硬規則清單 |
| **設計中** | 要驗證間距 / 圓角 / 字體 | rules-hard.md 或 rules-soft.md |
| **審查前** | 自查是否符合規範 | design-review.md 檢查清單 |
| **申請例外** | 需要突破軟規則 | exceptions.md 申請表單 |
| **新人上手** | 想理解為什麼 | design-philosophy.md |
| **實作參考** | 需要元件程式碼範例 | `ux-patterns` skill |

---

## 檔案導覽

```text
skills/design-rules/
├── SKILL.md
├── SKILL-DETAIL.md
├── SETUP-FOR-OTHER-PROJECTS.md
├── docs/
│   ├── rules-hard.md
│   ├── rules-soft.md
│   ├── design-philosophy.md
│   ├── free-zone.md
│   └── exceptions.md
├── checklist/
│   └── design-review.md
├── templates/
│   ├── token-constraints.json
│   └── exception-request.md
└── examples/
    └── design-rules-applied.md
```

---

## 核心概念：Hard / Soft / Free

### Hard Rules（硬規則）

- 文字大小：≥ 12px（WCAG AA 可讀性）
- 色彩對比度：≥ 4.5:1（正文）/ 3:1（圖表）
- 圓角值：只能選 4 / 8 / 16 / 9999px
- 顏色：只選系統色盤，CTA 必用 --color-brand-primary
- 間距規律：4px 倍數（4 / 8 / 12 / 16 / 20...）
- 語意色：錯誤提示必用 --color-semantic-error
- 通知：禁止原生 `alert()` / `confirm()`，一律用 Toast / Dialog
- 圖示：必須 SVG 元件庫，禁用 Emoji 作圖示
- 下拉：禁用原生 `<select>`，一律用元件庫 Select
- 對話框：底部操作區 `justify-end`，主要操作靠最右

違反 Hard Rule 的設計會被直接打回。

### Soft Rules（軟規則）

- 排版層級：推薦字體大小層級
- 間距尺度：推薦 4px 倍陣列合
- 視覺模式：推薦使用卡片 / 背景色 / 邊框等手法
- 互動情境：3 個以上情境用 Tabs；頁面標題雙語格式；副標題語氣平實；對比版面用修改前 / 修改後

違反 Soft Rule 時，檢查清單會提醒，但設計師可在 PR 中申請例外。

### Free Zone（自由空間）

- 版式編排：柵欄系統、層級佈局由設計師決定
- 微互動：動畫時長、延遲、過度效果
- 視覺強調：用哪種視覺重量表達重要性
- 圖片 / 插畫：選擇與風格完全自由

這是設計師展現風格與創意的空間。

---

## 使用流程

### 查詢規則

```text
情境：「我要設計一個按鈕，圓角該用多少？」

步驟 1: 打開 docs/rules-hard.md
步驟 2: 搜尋「radius」或「圓角」
步驟 3: 找到「圓角值：4 / 8 / 16 / 9999px」
步驟 4: 根據按鈕大小選擇合適的值
完成 ✓
```

### 自查前檢查

```text
情境：「設計完成了，提交 PR 前要確保符合規範」

步驟 1: 打開 checklist/design-review.md
步驟 2: 逐項勾選（□ → ☑）
  □ 所有文字 ≥ 12px
  □ 色彩對比度 ≥ 4.5:1
  □ 圓角只用 4/8/16/9999px
  ... (完整清單)
步驟 3: 所有 Hard 項都 ✓ 了？可提交
步驟 4: Soft 項有違反？在 PR 說明例外理由
完成 ✓
```

### 申請例外

```text
情境：「我想用 13px 作為特殊用途，可以嗎？」

步驟 1: 打開 docs/exceptions.md
步驟 2: 了解申請流程
步驟 3: 填寫 templates/exception-request.md
  - 規則名稱：Typography > Font Size
  - 申請理由：特殊用途（說明具體是什麼）
  - 影響範圍：僅限 XYZ 頁面
  - 期望有效期：此版本或永久
步驟 4: 在 PR 附加申請表，請 Reviewer 簽核
完成 ✓
```

---

## 常見問題 (FAQ)

### Q: 硬規則與軟規則的差別在哪？

**A:**

- 硬規則：系統必須遵守的邊界（無障礙合規、設計系統一致）- 打回
- 軟規則：高度推薦但理由充足可例外 - 提醒但允許
- 自由區：完全設計師決定 - 鼓勵創意

### Q: 我想用非標準的間距值，怎樣做？

**A:**

1. 確認是軟規則（推薦 4px 倍數）而非硬規則
2. 準備理由（例：視覺層級凸顯 or 回應式佈局需求）
3. 在 PR 說明中註記，或填寫例外申請表
4. 等 Reviewer 反饋

### Q: 新進設計師該從哪裡開始？

**A:**

1. 第一週：讀 `rules-hard.md` + 跑一次 `design-review.md` checklist
2. 第二週：讀 `design-philosophy.md`，理解為什麼
3. 第三週：試著設計一個小 feature，自查通過後送 PR

### Q: 既有設計要改嗎？

**A:**

否。規則向前看，新設計必須遵守，既有設計可逐步遷移。優化或大改版時，建議執行一次 checklist 逐步改進。

### Q: 這個 Skill 會自動檢查我的設計稿嗎？

**A:**

否。目前是人工查表型，設計師自查，Reviewer 手工驗證。未來可能升級為自動化檢查，但這個版本是低門檻、高彈性的人工模式。

---

## 相關資源

- [.agents/skills/designvault-constraints/SKILL.md](../../../.agents/skills/designvault-constraints/SKILL.md) - 看專案技術棧、設計令牌與輸出硬約束
- [.github/AI-RULES.md](../../../.github/AI-RULES.md) - 看共用 AI 決策規則
- `tokens.json` constraints 段落 - Token 約束定義
- [README.md](../../README.md) - 相關文檔導覽
- [../figma-token-sync/SKILL.md](../figma-token-sync/SKILL.md) - Token 同步管道

---

## 版本歷史

| Version | Date | Notes |
| --- | --- | --- |
| 1.0 | 2026-03-31 | 初始發布 |

---

## 如何貢獻

發現規則不夠清晰？想建議新規則？

1. 在 Slack `#claude-design` 或 GitHub Issue 提出
2. 填寫反饋表單（詳見 docs/exceptions.md）
3. 設計師團隊會定期審視，週期迭代
