# a11y-review 詳細流程 — 四層審查

**Last Updated:** 2026-11-06

本檔是「四層審查」的唯一定義：層 1 修復驗證／層 2 副作用／層 3 補充／層 4 人工。由 [SKILL.md](./SKILL.md) 按需載入；簽核判準只在 [reports/decision-matrix.md](./reports/decision-matrix.md)，本檔不重複。

---

## 層 1：修復驗證

讀上一份掃描結果，不自行重掃。來源依序為：本輪修復後的重掃結果（`../UNIFIED-ENTRY.md` Step 5），否則為 gate 的 scan 步驟結果。

```text
修復前掃描結果（若有）＋ 最新掃描結果
          ↓
- 原始失敗項：X 項
- 已修復：Y 項（修復率 Z%）
- 新增問題：N 項
```

本輪沒有修復時，以最新掃描結果為基準，修復率欄位標「不適用」。

本輪有修復時，另讀修復對照報告目錄的 `evidence.json` 逐項確認：每項 `result`、visual 項目是否有修改前後截圖、色彩組修改後對比是否達門檻。缺修改後截圖或標「無法擷取」的項目記為無法判定，交 decision-matrix 處理。

**檢查清單**：

- [ ] 掃描結果已解析
- [ ] 修復率已計算（或標不適用）
- [ ] 新增問題已識別並標上嚴重度
- [ ] 有修復時，`evidence.json` 每項已確認，無法判定的項目已列出

---

## 層 2：副作用檢查

檢查本次變更是否破壞其他功能或視覺設計。

**視覺層回歸**：

- [ ] 顏色修改是否破壞了設計層級
- [ ] 尺寸或位置修改是否導致佈局異常
- [ ] 字體修改是否影響可讀性

**功能層回歸**：

- [ ] 互動邏輯是否被意外改變
- [ ] 表單驗證是否被破壞
- [ ] 路由導航是否受干擾

**檢查方式**：審視修改範圍與影響，並依 `/opsx:apply` 實作內容推測可能的副作用。有修復對照報告時，比對畫面對照的修改前後截圖；`evidence.json` 的 `files` 涉及共用 CSS／版型，但影響範圍超出截圖裁切區的變動，列入層 4 人工確認。

**標記方式**：

```text
✅ 無副作用
⚠️ 微小副作用 — 列入層 4 人工決議
❌ 嚴重副作用 — 依 decision-matrix 判為 Block
```

---

## 層 3：補充檢查

掃描未涵蓋但 DesignVault 關注的檢查項。下列清單**只讀有命中的類別**：本次變更沒有涉及的類別直接標「不適用」，不必讀該檔。

| 類別 | 何時讀 | 清單 |
| --- | --- | --- |
| 3.a 設計系統 | 變更涉及色彩、字級、間距、互動元件 token | [checklist/design-system-a11y.md](./checklist/design-system-a11y.md) |
| 3.b 台灣在地 | 變更涉及中文排版、政府／金融流程、身分驗證 | [checklist/ta11y-custom.md](./checklist/ta11y-custom.md) |
| 3.c 已知誤判 | 掃描結果有疑似誤判 | [checklist/false-positives.md](./checklist/false-positives.md) |
| 3.d 視覺回歸 | 變更涉及 Modal、疊層、動畫、焦點樣式 | [checklist/visual-regression.md](./checklist/visual-regression.md) |
| 3.e 互動元件與 CSP | 變更涉及連結、按鈕、選單、換頁、燈箱觸發，或網站套用 CSP | [checklist/interaction-csp.md](./checklist/interaction-csp.md) |

修復建議需要時才查 `strategies/` 下對應主題的檔案。

---

## 層 4：人工決議

1. 依 [reports/human-decisions.md](./reports/human-decisions.md) 列出本次需要人工驗證的項目（含螢幕閱讀器測試）
2. 每項標上嚴重度與決議選項（✅ 通過／⚠️ 待驗證／❌ 需修改）
3. 輸出人工決議清單，等待審核者回覆
4. 依 [reports/decision-matrix.md](./reports/decision-matrix.md) 換算為 Allow／Block／Defer

---

## 輸出

報告使用 [reports/audit-report.template.md](./reports/audit-report.template.md)，存放路徑見 [SKILL.md](./SKILL.md)。變更通過簽核（Allow）並執行 `/opsx:archive` 時，報告移至 `output/checkpoints/archive/`。

---

## 無法自動化的項

以下項需要人工決議或螢幕閱讀器測試：

- 螢幕閱讀器實際朗讀效果（NVDA、VoiceOver）
- 真人使用者測試
- 跨頁面導覽一致性
- 影片字幕與音訊描述品質
- 認知層面的設計判斷
