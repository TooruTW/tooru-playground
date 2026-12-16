---
name: design-review-report-detail
description: 設計審核 HTML 報告產出器的完整輸入格式、佔位符規則與檔名約束。
---

# design-review-report — 審核報告 HTML 產出

## Interface

**Inputs:**

- `reviewData` (`object`, required): {pass: 1|2, date: YYYY-MM-DD, target: string, blocks: array, suggestions: array}
- `templatePath` (`string`, optional): 自訂 HTML 模板路徑
- `outputPath` (`string`, optional): 報告輸出路徑，不指定則寫入 `output/design-reviews/YYYY-MM-DD-pass{N}-{target}.html`

**Outputs:**

- `reportPath` (`string`): 生成的 HTML 報告路徑（output/design-reviews/{date}-{pass}-{target}.html）
- `reportUrl` (`string`): 報告的相對 URL

**Preconditions:**

- reviewData 包含必要欄位
- output/design-reviews 目錄可寫入

---

## 輸入格式

呼叫本 Skill 時，傳入以下結構：

```text
report_pass: 1 | 2
report_date: YYYY-MM-DD
report_target: <設計稿名稱，英文 kebab-case>
report_blocks:
  - section: <檢查面向，例：A. 文字對比度>
    item: <項目名稱>
    problem: <具體問題描述>
    threshold: <門檻值，如適用>
    actual: <實際值，如適用>
    suggestion: <修正建議>
report_suggests:
  - section: <檢查面向>
    item: <項目名稱>
    problem: <問題描述>
    suggestion: <改善建議>
report_noted:
  - section: <檢查面向>
    item: <項目名稱>
    note: <記錄內容>
```

---

## 執行流程

1. 讀取 `templates/report.html` 模板
2. 將輸入結構填入模板的佔位符變數（見下方佔位符說明）
3. 計算 Block / Suggest / Noted 各區塊數量
4. 根據 Block 數量決定結論文字：
   - Block ≥ 1 → 「⛔ 修正後重新提交此關卡」
   - Block = 0 且 Pass 1 → 「✅ 可進入 Pass 2」
   - Block = 0 且 Pass 2 → 「✅ 可交付工程師」
5. 從審核結果識別元件，產出 `{{components_html}}`
6. 確認 `output/design-reviews/` 目錄存在
7. 寫出 HTML 檔案至 `output/design-reviews/{{report_date}}-pass{{report_pass}}-{{report_target}}.html`

---

## 佔位符變數

模板中使用 `{{變數名}}` 格式的佔位符：

| 佔位符 | 說明 | 來源 |
| --- | --- | --- |
| `{{report_pass}}` | 審核關卡編號（1 或 2） | 輸入 |
| `{{report_pass_name}}` | 關卡名稱 | Pass 1 → 基線可用性閘口 / Pass 2 → 視覺一致性稽查 |
| `{{report_date}}` | 審核日期 YYYY-MM-DD | 輸入 |
| `{{report_target}}` | 設計稿名稱 | 輸入 |
| `{{block_count}}` | Block 項目數量 | 計算 |
| `{{suggest_count}}` | Suggest 項目數量 | 計算 |
| `{{noted_count}}` | Noted 項目數量 | 計算 |
| `{{issues_total}}` | Block + Suggest 總數 | 計算 |
| `{{conclusion}}` | 結論文字 | 計算 |
| `{{conclusion_class}}` | CSS class：`fail` 或 `pass` | 計算 |
| `{{issues_tbody_html}}` | Block + Suggest 的 `<tr>` rows（必須含 data-id / data-sev / data-title 屬性） | 展開 |
| `{{files_html}}` | 頁面視角的 `.file-card` elements | 展開 |
| `{{components_html}}` | 元件視角的 `.comp-intro` + `.comp-card` elements | 展開 |
| `{{comp_summary}}` | 元件摘要，例如「共識別 8 個元件類型，其中 4 個含 Block 問題」 | 填入 comp-intro |
| `{{noted_tbody_html}}` | Noted 的 `<tr>` rows | 展開 |

### 元件視角（`{{components_html}}`）

由 `la-design` 的 G. 元件識別摘要步驟產出，填入 `{{components_html}}` 佔位符。

格式：

```html
<div class="comp-intro">🧩 {comp_summary}</div>
<div class="comp-card">
  <div class="comp-header">
    <span class="comp-icon">{emoji}</span>
    <span class="comp-name">{ComponentName}</span>
    <span class="comp-name-zh">{中文名}</span>
    <div class="comp-pages">
      <span class="page-tag {p1|p2|pall}"><span class="dot"></span>{頁面}</span>
    </div>
    <span class="comp-count {comp-count-b|comp-count-s}">{N} Block / Suggest</span>
  </div>
  <div class="comp-issues-list">
    <div class="ci">
      <span class="ci-dot {ci-dot-b|ci-dot-s}"></span>
      <span class="ci-ref">#{編號}</span>
      <span>{問題摘要}</span>
    </div>
  </div>
</div>
```

### 清單自動生成說明

`issues_tbody_html` 中每個 `<tr>` 必須含以下三個 data 屬性，模板 JS 會自動讀取並生成「我的清單」：

```html
<tr data-id="1" data-sev="block" data-title="短標題描述 / 頁面"></tr>
```

- `data-id`：問題唯一編號（字串）
- `data-sev`：`block` 或 `suggest`（控制清單圓點顏色）
- `data-title`：在清單中顯示的短標題，建議格式「問題摘要 / 頁面」

---

## 檔名規則

```text
output/design-reviews/{YYYY-MM-DD}-pass{1|2}-{設計稿名稱}.html
```

- 日期格式：`YYYY-MM-DD`（執行當日）
- Pass 編號：`pass1` 或 `pass2`
- 設計稿名稱：英文 kebab-case，去除特殊字元，空格以 `-` 替換
- 範例：`2026-05-12-pass1-login-page.html`

---

## 約束

- HTML 檔案 SHALL 為自包含單檔（CSS inline，無外部 CDN 或字型）
- 不自動刪除既有報告（每次審核疊加，由設計師自行管理）
- 若 `report_target` 包含中文，轉換為拼音或英文描述後用於檔名
