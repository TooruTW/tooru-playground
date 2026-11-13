# design-rules — 設計規則查詢

不確定這樣設計對不對？直接問，拿到硬規則 ✓/✗ 判斷。

## 什麼時候用

設計過程中随時可用。跟 `design-system` 的差別：這個是「我有沒有違規？」，那個是「我能用什麼？」。

## 給什麼材料

- 設計描述，或直接問規則

## 在 Copilot 裡說什麼

```
這個按鈕圓角用 12px 可以嗎？
請檢查我的登錄頁設計是否符合設計系統規則
```

## 會拿到什麼

硬規則 ✓/✗ 判斷清單，軟規則建議，以及如何申請例外。

| 層級 | 定義 | 可否例外 |
|------|------|---------|
| 🔴 硬規則 | 必須遵守（排版 ≥12px、對比度 ≥4.5:1）| ❌ 不可例外 |
| 🟡 軟規則 | 推薦做法（間距組合、排版層級）| ✅ 可申請例外 |
| 🟢 自由空間 | 設計師創意空間（版式編排、微互動）| ✅ 完全自主 |

## 快速查詢

```
查硬規則 → docs/rules-hard.md
查軟規則 → docs/rules-soft.md
查自由空間 → docs/free-zone.md
申請例外 → docs/exceptions.md
查科學根據 → docs/design-philosophy.md
```

## 檔案結構

```
skills/design-rules/
├── SKILL.md                  # 完整說明與使用流程
├── docs/
│   ├── rules-hard.md        # 🔴 硬規則清單
│   ├── rules-soft.md        # 🟡 軟規則清單
│   ├── free-zone.md         # 🟢 自由空間
│   ├── exceptions.md        # 例外申請流程
│   └── design-philosophy.md # 規則科學根據
├── checklist/
│   └── design-review.md     # PR 審查檢查清單
└── templates/
    └── exception-request.md # 例外申請表單
```

## 使用場景

- **設計前** → 查硬規則確認約束
- **設計中** → 查軟規則參考推薦做法
- **PR 前** → 用 design-review.md 自查
- **例外需求** → 填寫 exception-request.md

## 相關資源

- [完整 SKILL 文檔](./SKILL.md)
- [硬規則清單](./docs/rules-hard.md)
- [軟規則清單](./docs/rules-soft.md)
