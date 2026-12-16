# a11y — 無障礙統一入口

**Last Updated:** 2026-11-06

提供專案路徑或 URL，選擇標準 × 等級 × 模式，AI 掃描、修復或完成交付前簽核。

## 快速開始

```text
/a11y <專案路徑 or URL>
```

選單、參數與報告格式只定義在 [UNIFIED-ENTRY.md](./UNIFIED-ENTRY.md)。預設 `--standard tw --level AA`，依據網站無障礙規範 115.05（數位發展部，依 WCAG 2.2），規則檔為 [scan/references/tw-accessibility-115.05.json](./scan/references/tw-accessibility-115.05.json)。

## 常見組合

| 輸入範例 | 情境 |
| --- | --- |
| `src/` → `1-B-G` | `/opsx:apply` 後、`/opsx:archive` 前的交付前簽核 |
| `src/` → `1-B-S` | 申請台灣標章前本機確認 |
| `src/` → `1-B-F` | 本機完整修復 |
| `https://site.com` → `1-B` | 已部署網站掃描報告 |
| `https://site.com` → `2-B` | 國際合規審查（已部署） |

## 會拿到什麼

- **[S] 只看問題**：🔴🟡🟢✅ 決策導向報告，每項先列台灣檢測碼、再列 WCAG 成功準則；TW-01～TW-06 另列「驗收慣例（非 115.05 條文）」
- **[F] 幫我修好**：報告 + 分批修復 + 重掃一次的前後差異
- **[G] 交付前簽核**：報告 + 四層審查 + Allow／Block／Defer 簽核

## 檔案結構

```text
a11y/
├── UNIFIED-ENTRY.md   # 選單、參數、報告格式、修復批次（從這裡開始）
├── SKILL.md           # skill 入口
├── SKILL-DETAIL.md    # gate 流程、環境依賴、完成條件
├── EXAMPLES.md        # 報告與修復提示範例（按需讀）
├── scan/              # 底層掃描模組
│   └── references/    # 規則檔 tw-accessibility-115.05.json、checklist、patterns 等
└── review/            # 底層審查模組
    ├── checklist/     # 層 3 補充檢查清單（只讀有命中的類別）
    ├── reports/       # 報告範本、決策矩陣、人工決議項目
    └── strategies/    # 修復指南
```

## 外部標準對照

[GitHub awesome-copilot a11y 映射表](./scan/references/github-awesome-copilot-mapping.md) 是補充參考，審查時想交叉驗證或需要框架特定實務時查詢，不影響簽核決策。驗證紀錄見 [mapping-validation](./scan/references/github-awesome-copilot-mapping-validation.md)。
