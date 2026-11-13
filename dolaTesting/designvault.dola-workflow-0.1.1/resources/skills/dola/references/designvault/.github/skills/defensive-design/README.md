# defensive-design — 設計稿 QA

設計畫完，交工程師前，讓 AI 扮資深設計主管審查 UI 健壯度。

## 什麼時候用

設計畫完、準備交切版前。跟 `a11y` 的差別：這個看設計，那個看程式碼。

## 給什麼材料

- 功能描述 + 用戶是誰（兩者直接影響審查結果）

## 在 Copilot 裡說什麼

```
請審查我的「訂單列表頁」，功能有搜尋、篩選、分頁，用戶是企業採購人員
```

## 會拿到什麼

四層審查報告（五態、Nielsen、佈局、DesignOps），加上 Allow / Revise / Block 簽核。

---

## ✨ 功能

- 🛡️ **五態完整性** — 確認 Loading / Empty / Error / Success / Partial Success 全部設計到位
- 📐 **Nielsen Heuristics** — 依據 #1、#4、#5、#9 四條核心易用性原則審查
- 📏 **佈局寬容度** — 驗證 2x 文字長度不跑版、100ms 內互動回饋
- 🔧 **DesignOps 健康度** — 檢查 Token 化程度、組件化率、規範一致性
- 👤 **設計主管視角** — 不只是清單機器人，給出有觀點的總評與建議
- ✅ **簽核決策** — Allow / Revise / Block 三種明確結論

---

## 🆚 與其他 Skills 的分工

| Skill              | 關注點            | 受眾   |
| ------------------ | ----------------- | ------ |
| `a11y`             | WCAG 合規、無障礙 | 設計師 |
| `code-review`      | 程式碼品質、安全  | 工程師 |
| `defensive-design` | UI 韌性、UX 品質  | 設計師 |

三者互補，建議在 PR 審查階段一起執行。

---

## 📖 使用方式

在 GitHub Copilot Chat 或 Claude Code 中輸入：

```
/defensive-design
```

提供以下任一輸入：

- **功能描述**：「審查我的訂單列表頁，功能包含搜尋、篩選、排序」
- **設計描述**：貼上設計稿說明或截圖描述
- **git diff**：貼上包含 Vue/React 元件的 diff

---

## 📂 檔案結構

```
skills/defensive-design/
├── SKILL.md                      # 主要工作流程與 Persona 定義
├── README.md                     # 本文件
├── SETUP-FOR-OTHER-PROJECTS.md   # 複用指南
├── checklist/
│   ├── five-states.md            # 五態完整性檢查清單
│   ├── nielsen-heuristics.md     # Nielsen #1 #4 #5 #9 審查問題集
│   ├── layout-resilience.md      # 佈局寬容度 + 反饋即時性
│   └── designops.md              # Token 化、組件化、規範一致性
└── reports/
    ├── audit-report.template.md  # 審查報告範本
    └── decision-matrix.md        # Allow / Revise / Block 決策框架
```

---

## 相關資源

- [a11y Skill](../a11y/) — 無障礙合規審查
- [Code Review Skill](../code-review/) — 程式碼品質審查
- [README.md](../../../README.md) — DesignVault 使用入口與規則放置地圖
- [.github/AI-RULES.md](../../../.github/AI-RULES.md) — 共用 AI 決策規則
