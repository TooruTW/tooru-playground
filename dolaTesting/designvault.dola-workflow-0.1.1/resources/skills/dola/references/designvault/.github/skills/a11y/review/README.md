# a11y/review — 審查模組

**Last Updated:** 2026-11-06

`review/` 是 `a11y` 的審查層，由 gate 模式（`/a11y <路徑> --mode G`）載入，執行四層審查並產出簽核決策（Allow／Block／Defer）。

## 目錄結構

```text
review/
├── SKILL.md             # 模組入口
├── SKILL-DETAIL.md      # 四層審查唯一定義
├── checkpoint.md        # OpenSpec 交付前檢查的操作說明
├── checklist/           # 層 3 補充檢查清單（只讀有命中的類別）
├── reports/
│   ├── decision-matrix.md         # 簽核判準唯一定義
│   ├── human-decisions.md         # 層 4 人工決議項目
│   └── audit-report.template.md   # 審查報告範本
└── strategies/          # 修復指南（按需讀）
```

## 指標

- 四層審查定義：[SKILL-DETAIL.md](./SKILL-DETAIL.md)
- 簽核判準：[reports/decision-matrix.md](./reports/decision-matrix.md)
- gate 流程：[../SKILL-DETAIL.md](../SKILL-DETAIL.md)
