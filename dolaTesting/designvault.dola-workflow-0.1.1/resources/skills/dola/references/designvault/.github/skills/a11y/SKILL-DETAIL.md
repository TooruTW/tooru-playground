# a11y — gate 流程、環境依賴與完成條件

**Last Updated:** 2026-11-06

本檔由 `SKILL.md` 按需載入，只定義 gate 模式的流程、環境依賴與完成條件。選單、參數、報告格式與修復批次只在 [UNIFIED-ENTRY.md](./UNIFIED-ENTRY.md)，本檔不重複。

**適用工具**：Claude Code、GitHub Copilot

---

## gate 模式流程

`a11y_mode: gate`（選單 [G]）。交付前檢查（`/opsx:apply` 後、`/opsx:archive` 前）一律走此模式。

```text
Step 0 範圍
  └─ 依 UNIFIED-ENTRY.md 1b 確認 a11y_scope；front 時依 1d 辨識前台並取得確認

Step 1 scan
  └─ 依 UNIFIED-ENTRY.md Step 2–3 產出掃描報告（預設 --standard tw --level AA），只含確認後的範圍
  └─ 同一輪已有修復後的重掃結果（UNIFIED-ENTRY.md Step 5）時直接沿用，不再重掃

Step 2 review
  └─ 載入 review/SKILL.md，跑四層審查：修復驗證／副作用／補充／人工
  └─ 四層定義只在 review/SKILL-DETAIL.md
  └─ 同一輪有 fix 時，review 讀修復對照報告與 evidence.json（UNIFIED-ENTRY.md「修復對照報告」）

Step 3 簽核
  └─ 依 review/reports/decision-matrix.md 輸出 Allow／Block／Defer 三者之一
  └─ 報告使用 review/reports/audit-report.template.md
  └─ 簽核結果標明範圍：「只有前台」時寫明「僅代表前台，後台未檢查」
```

### 簽核後行動

判準只在 [decision-matrix.md](./review/reports/decision-matrix.md)，本表只列各結果的後續行動。

| 簽核結果 | 後續行動 | 工作流狀態 |
| --- | --- | --- |
| ✅ Allow | 執行 `/opsx:archive` | 完成 |
| ❌ Block | 回 `/opsx:apply` 或以 [F] 修復，修完再跑一次 gate | 暫停 |
| ⚠️ Defer | 依 decision-matrix.md 的 Defer 條件建 Issue 後可 archive | 有條件通過 |

### 常見誤解

- 輸出掃描報告或 audit-report 不等於完成；gate 只有在產出簽核結果並執行對應行動後才終止
- scan 與 fix 模式不產出簽核；要簽核必須走 gate
- 人工審查（層 4）不可跳過

---

## 環境依賴

| 檢查 | 準則 | 環境需求 | 僅靜態可判定 |
| --- | --- | --- | --- |
| 結構語意（標題、landmark、alt） | 1.1.1、1.3.x 等 | 純靜態 | ✅ 是 |
| 驗收慣例 TW-01～TW-06 | 非 115.05 條文 | 靜態為主；TW-03 3-Tab 需 🌐 | 部分 |
| 色彩對比 🌐 | 1.4.3、1.4.11 | 瀏覽器 | ❌ 否 |
| Skip Link 目標節點 🌐 | 2.4.1 | 瀏覽器 | ❌ 否 |
| ARIA 屬性值與允許屬性 🌐 | 4.1.2（4.1.1 已於 WCAG 2.2 刪除） | 瀏覽器（axe-core ≥ 4.8） | ❌ 否 |
| Tab 序列／焦點可見與不被遮擋 | 2.1.x、2.4.3、2.4.7、2.4.11 | 瀏覽器 | ❌ 否 |
| Reflow（320px） | 1.4.10 | 瀏覽器 | ❌ 否 |
| 目標尺寸 | 2.5.8 | 瀏覽器 | ❌ 否 |

> 🌐 需啟動開發伺服器並以 Playwright 存取。缺瀏覽器環境時該項標記「無法判定（環境不足）」，不得判定通過。

---

## 相關資源

- [UNIFIED-ENTRY.md](./UNIFIED-ENTRY.md)：選單、參數、報告格式、修復批次
- [scan/SKILL.md](./scan/SKILL.md)：自動掃描
- [review/SKILL.md](./review/SKILL.md)：四層人工審查
- [SETUP-FOR-OTHER-PROJECTS.md](./SETUP-FOR-OTHER-PROJECTS.md)：在其他專案使用的方式
