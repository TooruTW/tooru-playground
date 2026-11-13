# 已知誤判排除清單

本清單記錄 a11y scan 工具的已知自動偵測誤判，幫助設計師和審查者快速識別「非真實問題」的項目。

---

## 1. 圖表色彩對比豁免

### 症狀

ECharts / Plotly / Chart.js 等圖表庫的色彩對比度不符合 WCAG 1.4.3

### 原因

**WCAG 2.2 豁免項**：資訊圖表不在 1.4.3 色彩對比要求的範圍內（只要求前景與背景分離）

### 處理方式

- ✅ **排除此項失敗**不計入無障礙合規檢查
- ✅ **但**應提供 **文字描述** 或 **表格跳轉** 替代方案
- 建議標註在圖表下方：「此圖表的數據以表格形式提供於下方」

### 參考

- [WCAG 2.2 1.4.3 Contrast (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum)

---

## 2. 第三方 iframe 無法控制

### 症狀

- Google Maps iframe 色彩對比不足
- YouTube 嵌入影片無障礙檢查失敗
- Stripe 支付表單有 ARIA 屬性問題

### 原因

**超出開發者控制範圍**。第三方 iframe 內容由外部服務管理，網站無法修改

### 處理方式

- ✅ **排除此項**不計入合規檢查
- ✅ **應標註** iframe 的 `title` 或 `aria-label`，說明其用途
- ✅ **應提供替代方案**（例如 Google Maps 可提供文字地址、電話）

### 範例修正

```html
<!-- ❌ 之前 -->
<iframe src="https://www.google.com/maps/..."></iframe>

<!-- ✅ 之後 -->
<iframe
  src="https://www.google.com/maps/..."
  title="公司位置：台北市中山區南京東路 123 號"
  aria-label="Google Maps 顯示公司地址位置"
></iframe>

<!-- 補充文字替代 -->
<p>我們位於<strong>台北市中山區南京東路 123 號</strong>，電話：02-XXXX-XXXX</p>
```

### 參考

- [WCAG 2.2 2.4.1 Bypass Blocks](https://www.w3.org/WAI/WCAG22/Understanding/bypass-blocks)

---

## 3. 動態載入內容（lazy-loading）的時序問題

### 症狀

圖片或元素的 alt text 或對比度在首次掃描時不存在，但動態載入後才出現

### 原因

a11y scan 的 Playwright 驗證時序問題，或網頁的動態內容延遲載入

### 處理方式

- ✅ **檢查代碼是否已正確實裝** alt text 或 ARIA 屬性
- ✅ **手動測試**確認內容最終是否加載成功
- ✅ **若確認實裝無誤**，排除此項結果

### 範例修正

```html
<!-- 動態載入圖片 -->
<img
  src=""
  loading="lazy"
  alt="產品截圖：展示儀表板功能"
  onload="console.log('Image loaded with accessible alt text')"
/>
```

### 參考

- [Web Accessibility via Playwright Testing](../../scan/references/playwright.md)

---

## 4. CSS-Only 裝飾元素

### 症狀

純 CSS 生成的裝飾（點線、箭頭、背景圖案）被識別為缺少替代文本

### 原因

自動偵測工具無法區分「裝飾」和「功能」元素

### 處理方式

- ✅ **使用 `aria-hidden="true"`** 隱藏裝飾元素
- ✅ **確認視覺結構不依賴該裝飾**（即移除後仍可理解）

### 範例修正

```html
<!-- ❌ 之前 -->
<div class="decoration-box">裝飾元素</div>

<!-- ✅ 之後 -->
<div class="decoration-box" aria-hidden="true"></div>
```

### 參考

- [WAI-ARIA 1.2: Using aria-hidden](https://www.w3.org/WAI/ARIA/apg/practices/hiding-semantics/)

---

## 5. SVG 圖標的誤判

### 症狀

內嵌 SVG 圖標被檢測為「缺少 title」或「對比度不符」

### 原因

- SVG 的 `<title>` 標籤被誤認為 HTML title
- SVG 的筆畫顏色被誤判為前景色

### 處理方式

- ✅ **SVG 圖標應使用 `<title>` 和 `<desc>`** 提供文本替代
- ✅ **或在父標籤使用 `aria-label`**
- ✅ **若圖標純粹裝飾**，使用 `aria-hidden="true"`

### 範例修正

```html
<!-- ✅ 正確做法 -->
<svg role="img" aria-label="下載按鈕">
  <title>下載</title>
  <desc>點擊以下載檔案</desc>
  <path d="..." fill="currentColor" />
</svg>
```

### 參考

- [WCAG: Using WAI-ARIA to enhance SVG accessibility](https://www.w3.org/WAI/ARIA/apg/patterns/icon/)
- `strategies/aria-patterns.md`

---

## 6. 響應式設計時的偽元素

### 症狀

`::before` 或 `::after` 偽元素的顏色或對比度在某些尺寸下不符合

### 原因

媒體查詢改變了偽元素的樣式，工具無法同時測試所有斷點

### 處理方式

- ✅ **檢查所有媒體查詢斷點** (320px, 768px, 1024px etc.)
- ✅ **確認在所有尺寸下都符合對比度**
- ✅ **若只在某尺寸問題**，修改該層級的樣式

### 參考

- `references/reflow-responsive.md`

---

## 7. 表單驗證的時序問題

### 症狀

表單驗證錯誤訊息的 ARIA 屬性在客戶端驗證後才附加

### 原因

JavaScript 動態添加 `aria-describedby` 或 `aria-invalid`，首次掃描時不存在

### 處理方式

- ✅ **檢查代碼是否在驗證時動態添加 ARIA 屬性**
- ✅ **測試表單提交，確認錯誤通知出現**
- ✅ **若實裝無誤**，排除初始掃描結果

### 參考

- `strategies/form-accessibility.md`

---

## 如何使用本清單

1. **在 review 層 3.c 參考**：若掃描報告中的失敗項符合上述任何情況，排除計算
2. **建立 project issue 標籤**：標籤為 `a11y:false-positive`，便於追蹤
3. **持續更新**：發現新的誤判類型時，新增到本清單

---

## 新增誤判項

發現新的誤判類型？請：

1. 記錄症狀、原因、處理方式
2. 提交 PR 或 issue 到 DesignVault 倉庫
3. 同時回報到 [a11y-tw-audit-skill 上游](https://github.com/DopplerKuo/a11y-tw-audit-skill/issues)（若為工具本身問題）

---

**最後更新**：2026-11-04
