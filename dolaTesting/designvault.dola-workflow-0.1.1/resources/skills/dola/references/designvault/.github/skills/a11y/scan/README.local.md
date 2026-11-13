# DesignVault a11y scan 本地版本說明

## 概況

本目錄包含 [DopplerKuo/a11y-tw-audit-skill](https://github.com/DopplerKuo/a11y-tw-audit-skill) 的本地複本，用於 DesignVault 設計團隊的無障礙檢查工作流。

**版本：** 參見 [.meta.yaml](.meta.yaml)  
**原始倉庫：** https://github.com/DopplerKuo/a11y-tw-audit-skill  
**授權：** MIT

---

## 快速開始

### 前置條件

- Claude Code（需有 Claude Pro / Max / Team / Enterprise 訂閱）
- Node.js 18+（供 Playwright runtime 驗證使用）

### 使用方式

本地不提供上游的 `/a11y-tw` 指令，一律由統一入口 `/a11y` 呼叫（參數見 [../UNIFIED-ENTRY.md](../UNIFIED-ENTRY.md)）：

```
/a11y src/
/a11y src/components/Modal.vue --mode S
/a11y src/ --criteria 1.4.3,2.4.7
```

規則以網站無障礙規範 115.05（數位發展部，依 WCAG 2.2）為準，規則檔為 [references/tw-accessibility-115.05.json](./references/tw-accessibility-115.05.json)。

---

## 本地自訂

### 排除已知誤判

請參照 [`../review/checklist/false-positives.md`](../review/checklist/false-positives.md)，了解如何排除本工具的已知自動偵測誤判。

### 設定掃描範圍

根據實際需求，修改 Claude Code Skill 的掃描目標路徑和準則篩選條件。

---

## 已知限制

- **自動化覆蓋度：** 約 30%。其他 70% 需要人工測試（螢幕閱讀器、真人使用者等）
- **無法檢查的項：**
  - 螢幕閱讀器實際朗讀效果
  - 跨頁面導覽一致性
  - 影片字幕與音訊描述品質
  - 認知層面的主觀判斷

- **不適用的技術：**
  - 非 Web 技術（原生 App、桌面應用）
  - 外部 iframe（例如 Google Maps、YouTube）

---

## 更新檢查

版本更新策略由 `.meta.yaml` 中的 `updateStrategy` 決定，目前為 `manual`：維護者手動比對上游差異，團隊評估後決定是否升級，版本紀錄見 [`.meta.yaml`](./.meta.yaml)。本地已依 115.05 規範改寫標準語意，升級時不得覆蓋本地的入口與報告格式。

---

## 回報問題

如發現本工具的誤判或限制，請：

1. 向 [DopplerKuo/a11y-tw-audit-skill](https://github.com/DopplerKuo/a11y-tw-audit-skill/issues) 回報（若是工具本身的問題）
2. 或向 DesignVault 維護者回報（若是本地配置問題）

---

## 參考資源

- 📖 [原始倉庫 README](./README.md)
- 📋 [逐條檢查清單](./references/checklist.md)
- 🎨 [React / Next.js 無障礙模式](./references/patterns.md)
- ⚙️ [Playwright 驗證參考](./references/playwright.md)
- 🎯 [色彩對比演算法](./references/contrast.md)
- 📚 [WCAG 2.2 Quick Reference](https://www.w3.org/WAI/WCAG22/quickref/?versions=2.2&levels=aa)
- 🇹🇼 網站無障礙規範 115.05（數位發展部，依 WCAG 2.2）：[references/tw-accessibility-115.05.json](./references/tw-accessibility-115.05.json)
