# OpenSpec 無障礙交付前檢查

**Last Updated:** 2026-11-06

## 概述

無障礙檢查是 OpenSpec 工作流的必經關卡：`/opsx:apply` 完成後，變更須通過 a11y gate 簽核才能進入 `/opsx:archive`。交付前檢查情境 a11y 一律 on（各開發階段的預設值見 `.github/agents/dola/A11Y-ENTRY.md`）。

```text
/opsx:apply（實作功能）
     ↓
【交付前檢查：/a11y <路徑> --mode G】← 必經
     ├─ scan（自動）
     ├─ review 層 1 修復驗證／層 2 副作用／層 3 補充／層 4 人工
     └─ 簽核：Allow／Block／Defer
     ↓
/opsx:archive（歸檔）
```

---

## 執行方式

### 步驟 1：執行 gate

```text
/a11y src/ --mode G

# 只檢查指定準則
/a11y src/ --mode G --criteria 1.4.3,2.4.7
```

流程與完成條件見 [../SKILL-DETAIL.md](../SKILL-DETAIL.md)，四層定義見 [SKILL-DETAIL.md](./SKILL-DETAIL.md)。

### 步驟 2：依簽核結果行動

判準只在 [reports/decision-matrix.md](./reports/decision-matrix.md)：

- **Allow** → 執行 `/opsx:archive`
- **Defer** → 依 decision-matrix 的 Defer 條件建 Issue 後可 archive
- **Block** → 回 `/opsx:apply` 或以 `/a11y src/ --mode F` 修復，修完再跑一次步驟 1

修復時依掃描報告的修復類型處理：🔧 套用建議修改、🎨 與設計師確認視覺影響、🏗️ 台灣頁面補強、📝 依指引手動實作。

---

## 常見問題

**Q：每個變更都要做無障礙檢查嗎？**
A：交付前檢查情境一律要跑 gate，無論功能大小。spike、feature dev 階段的預設值見 `.github/agents/dola/A11Y-ENTRY.md`。

**Q：人工測試需要多久？**
A：High 項通常 1–2 小時，取決於功能複雜度和可用測試資源；SLA 見 decision-matrix.md。

**Q：我們沒有螢幕閱讀器怎麼辦？**
A：NVDA 可免費下載用於 Windows，VoiceOver 內建於 macOS。建議團隊配備至少一個測試環境。

---

## 參考資源

- [四層審查定義](./SKILL-DETAIL.md)
- [簽核判準與 SLA](./reports/decision-matrix.md)
- [人工決議項目](./reports/human-decisions.md)
- [已知誤判排除清單](./checklist/false-positives.md)
- [修復建議庫](./strategies/)
