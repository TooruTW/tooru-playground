---
name: rwd-mobile-first-auditor
description: |
  Mobile-First Indexing auditor for RWD design & code compliance.
  Ensures content parity between mobile and desktop, optimizes Core Web Vitals,
  validates SEO structure, and generates compliance reports aligned with Google's
  Mobile-First Indexing standards.
license: MIT
caller: la-quality
metadata:
  author: Anonymous
  version: "2.0"
---

# RWD Mobile-First Auditor Skill — 行動優先索引合規審計

## Interface

**Inputs:**

- `auditTarget` (`string`, required): "design" | "code" | "both"
- `designPath` (`string`, optional): Figma 連結或設計稿路徑 (auditTarget="design"|"both" 時)
- `codePath` (`string`, optional): 程式碼根目錄 (auditTarget="code"|"both" 時)
- `outputPath` (`string`, optional): 報告輸出路徑，不指定則寫入 `output/rwd-audits/YYYY-MM-DD-{target}.md`

**Outputs:**

- `contentParity` (`object`): 行動端 vs 桌面端內容對等檢查結果
- `cwvScores` (`object`): Core Web Vitals 評分
- `seoCompliance` (`object`): SEO 結構驗證
- `report` (`string`): 完整審查報告
- `outputPath` (`string`): 報告寫出路徑，預設 `output/rwd-audits/YYYY-MM-DD-{target}.md`

**Preconditions:**

- 設計或程式碼路徑有效
- design audit 需要 Figma 存取權
- `output/rwd-audits/` 目錄可寫入

---

## 🎯 核心理念

Mobile-First Indexing (MFI) 不僅是 SEO 排名因素，更是**技術架構的重構宣示**。Google 爬蟲以手機版內容作為主要評分依據時，設計和程式碼必須遵循以下金律：

> 🔴 **硬規則**：行動端有的，桌面端也要有。行動端沒有的，桌面端也不能是核心內容。

本 Skill 將此理念具體化為四層審查框架：

| 層級        | 檢查維度        | 目標                                                               |
| ----------- | --------------- | ------------------------------------------------------------------ |
| **Layer 1** | 內容等價性      | 行動 ↔ 桌面內容 100% 同步 (禁止 `display: none` 隱藏 SEO 關鍵文字) |
| **Layer 2** | Core Web Vitals | CLS / LCP / FID 優化 + 圖片響應式載入 + 觸控精準度                 |
| **Layer 3** | 結構化資料      | JSON-LD Schema / Rich Snippets / 搜尋結果呈現                      |
| **Layer 4** | SEO 稽核        | H1-H6 標籤一致性 / 語意 HTML / Sitemap 完整性                      |

---

## 🔍 檢查流程

本 Skill 按以下順序進行檢查：

1. **行動優先內容** — 320px 以上的功能完整性
2. **內容等價性** — 行動版內容是否完整（禁止 `display: none` 隱藏邏輯內容）
3. **Core Web Vitals** — CLS / LCP / INP 優化
4. **響應式佈局** — 斷點規則、文字寬度、圖片 srcset
5. **結構化資料** — JSON-LD / Schema.org 完整性
6. **SEO 稽核** — H1-H6 階層、連結、Sitemap

完整檢查清單見下方各章節。

---

## 📋 檢查清單 (Checkpoints)

### A. 內容等價性檢查 (Content Parity)

**關鍵問題**：如果我在手機上看不到某段文字，那這段文字是否具備 SEO 價值？

```
- [ ] 行動端是否隱藏了任何 <h1> 到 <h6> 標題？
- [ ] 是否使用 display: none 或 hidden (Tailwind) 隱藏導航連結？
- [ ] 表格、列表在行動端是否刪除（應改用響應式組件，如 Accordion）？
- [ ] 圖片、視訊、重要 CTA 是否在行動端移除？
- [ ] 複雜佈局（多欄、側邊欄）是否在行動端採用摺疊面板，而非刪除？
```

**修復指南**：

- ❌ 錯誤：`<h2 class="hidden sm:block">Desktop Only</h2>`
- ✅ 正確：`<details><summary>更多資訊</summary><h2>...</h2></details>`

---

### B. Core Web Vitals 最佳化 (Core Web Vitals Optimization)

**CLS (Cumulative Layout Shift)**：防止佈局偏移

```
- [ ] 所有 <img> 標籤是否設定 width / height 屬性？
- [ ] 是否使用 CSS aspect-ratio 或 Tailwind aspect-* 預定寬高比？
- [ ] iframe、廣告、影片容器是否設定預期高度？
- [ ] 字型載入是否使用 font-display: swap 避免 FOIT（Flash of Invisible Text）？
```

**LCP (Largest Contentful Paint)**：加速首屏渲染

```
- [ ] 首屏主要圖片（Hero Image）是否禁用 loading="lazy"？
- [ ] LCP 圖片是否設定 fetchpriority="high"？
- [ ] 關鍵 CSS 是否內嵌 <style> 中（Critical CSS）？
- [ ] 是否移除阻塞性 JavaScript（defer / async）？
```

**FID / INP (Interaction to Next Paint)**：改善互動體驗

```
- [ ] 所有按鈕、連結尺寸是否 ≥ 44x44px？
- [ ] 相鄰互動元素間距是否 ≥ 8px？
- [ ] 長按鈕（如導航列）是否避免 flex gap 過小導致誤觸？
- [ ] 互動反饋是否在 100ms 內完成（視覺回饋、顏色變化）？
```

---

### C. 結構化資料 & Schema.org (Structured Data & Schema.org)

**JSON-LD 基礎檢查**

```
- [ ] 首頁是否包含 schema.org/Organization？
- [ ] 文章頁是否包含 schema.org/Article（headline、image、datePublished）？
- [ ] 產品頁是否包含 schema.org/Product（name、image、price、ratingValue）？
- [ ] 麵包屑導航是否使用 schema.org/BreadcrumbList？
```

**行動搜尋結果優化**

```
- [ ] JSON-LD 中的圖片尺寸是否符合 Google Rich Snippets 要求（≥ 1200x630px）？
- [ ] 結構化資料是否在行動版中也完整保留？
- [ ] 是否為常見視圖提供了正確的 @type（Article / NewsArticle / BlogPosting）？
```

---

### D. SEO 內容稽核 (SEO Content Audit)

**HTML 標籤完整性**

```
- [ ] 每個頁面是否只有 1 個 <h1> 標籤？
- [ ] H2-H6 階層是否遵循邏輯順序（不跳級，如 H1 → H3）？
- [ ] 在行動端 H1 字體是否 ≥ 12px，且對比度 ≥ 4.5:1？
```

**響應式內容檢查**

```
- [ ] 文字行長是否在 50-75 字元（中文 25-37 字）？
- [ ] 圖片是否使用 srcset + sizes 實現響應式載入？
- [ ] <picture> 標籤是否為不同斷點提供最適合的圖片版本？
```

**連結與導航**

```
- [ ] 內部連結是否在行動端完整保留？
- [ ] 導航選單是否在所有斷點可訪問（漢堡選單、固定標籤列等）？
- [ ] 是否避免了「行動端導航隱藏」導致 Googlebot 無法爬取？
```

---

### E. 響應式斷點驗證 (Responsive Breakpoints)

**Tailwind 標準斷點**

```
Breakpoint | Min-width | 檢查項
----------|-----------|--------
sm        | 640px     | 平板直向（iPad）
md        | 768px     | 平板橫向
lg        | 1024px    | 筆電
xl        | 1280px    | 桌面
2xl       | 1536px    | 寬螢幕

- [ ] 在 sm 斷點（320px-639px）內容是否 100% 可讀？
- [ ] 在每個斷點間轉換時是否有 layout shift？
- [ ] 在 md 斷點是否正確切換多欄佈局？
- [ ] 在 2xl 時內容是否維持在 max-w-[900px]？
```

---

## 🚨 常見違規與修復

### 違規 #1：行動端隱藏關鍵 SEO 文字

```vue
<!-- ❌ 不符合 MFI -->
<h2 class="hidden sm:flex">特色功能</h2>
<ul class="hidden sm:list">
  <li><a href="/feature-1">功能 1</a></li>
  <li><a href="/feature-2">功能 2</a></li>
</ul>

<!-- ✅ 符合 MFI -->
<details class="sm:open">
  <summary class="sm:hidden">特色功能</summary>
  <ul>
    <li><a href="/feature-1">功能 1</a></li>
    <li><a href="/feature-2">功能 2</a></li>
  </ul>
</details>
```

**原因**：Google Crawler 優先索引行動版，如果行動端看不到這些連結，SEO 權重會下降。

---

### 違規 #2：圖片無寬高比，導致 CLS

```vue
<!-- ❌ 不符合 Core Web Vitals -->
<img src="hero.jpg" alt="Hero" />

<!-- ✅ 符合 Core Web Vitals -->
<img
  src="hero.jpg"
  alt="Hero"
  width="1600"
  height="900"
  class="w-full h-auto aspect-video"
  loading="lazy"
/>
```

**原因**：圖片載入時會撐開佈局，導致 CLS > 0.1（不合格）。

---

### 違規 #3：觸控目標過小或過擠

```vue
<!-- ❌ 不符合 WCAG 2.2 AA -->
<button class="w-6 h-6 text-xs">Like</button>
<button class="w-6 h-6 text-xs ml-1">Share</button>

<!-- ✅ 符合 WCAG 2.2 AA + MFI -->
<button class="w-11 h-11 text-sm">Like</button>
<button class="w-11 h-11 text-sm ml-2">Share</button>
```

**原因**：在行動裝置上，44x44px 是最小可靠觸控目標；8px 間距避免誤觸。

---

### 違規 #4：表格在行動端截斷或溢出

```vue
<!-- ❌ 不符合 MFI -->
<table>
  <tr>
    <td>Product</td>
    <td>Price</td>
    <td>Stock</td>
    <td>Action</td>
  </tr>
</table>
<!-- 行動端會水平滾動甚至截斷內容 -->

<!-- ✅ 符合 MFI -->
<table class="w-full border-collapse">
  <tr class="block mb-4 border">
    <td class="block text-sm"><strong>Product:</strong> Item</td>
    <td class="block text-sm"><strong>Price:</strong> $10</td>
    <td class="block text-sm"><strong>Stock:</strong> In</td>
    <td class="inline-block"><button>Buy</button></td>
  </tr>
</table>
```

**原因**：MFI 要求行動端不能有水平滾動條；表格需要重新排版為卡片格式。

---

## 📊 簽核決策框架

| 優先度    | 項目類型                                   | 決策               | SLA  |
| --------- | ------------------------------------------ | ------------------ | ---- |
| 🔴 High   | 內容等價性違反、H1-H6 不一致、SEO 連結隱藏 | ❌ Block           | 24h  |
| 🔴 High   | CLS > 0.25 / LCP > 4s                      | ❌ Block           | 24h  |
| 🟡 Medium | 觸控目標 < 44px、間距 < 8px                | 🟡 Revise          | 72h  |
| 🟡 Medium | Structure Data 缺失                        | ⏸️ Defer + Promise | 72h  |
| 🟢 Low    | 字型優化、非關鍵圖片 loading="lazy"        | ✅ Allow           | 無限 |

---

## 📝 報告輸出格式

所有報告應遵循以下統一格式：

```markdown
# RWD Mobile-First Indexing 審計報告

## 決策結論 (置頂)

✅ Allow / 🟡 Revise / ❌ Block

理由：（簡述核心決策因素）

---

## 審查摘要

| 檢查項          | 結果       | 優先度    | 備註                       |
| --------------- | ---------- | --------- | -------------------------- |
| 內容等價性      | ✅ Pass    | 🔴 High   | 行動端包含所有 H1-H3 標題  |
| Core Web Vitals | 🟡 Warning | 🟡 Medium | LCP 3.8s，建議優化首屏圖片 |
| 結構化資料      | ❌ Fail    | 🟡 Medium | 缺少 schema.org/Article    |

---

## 詳細發現

### 1. 內容等價性 [✅ Pass]

- 確認行動端顯示所有邏輯內容
- 無 display: none 隱藏關鍵文字

### 2. Core Web Vitals [⚠️ Needs Improvement]

- **CLS**: 0.08 ✓ (< 0.1)
- **LCP**: 3.8s ⚠️ (需 < 2.5s)
- **建議**：為主 Hero 圖片設定 fetchpriority="high"

---

## 簽核

審查員：　　　　　　　日期：　　　　　　

決策：✅ Allow / 🟡 Revise / ❌ Block
```

---

## 🔗 相關連結

- [Google Mobile-First Indexing Guide](https://developers.google.com/search/mobile-first-indexing)
- [Core Web Vitals](https://web.dev/vitals/)
- [Schema.org Documentation](https://schema.org/)
- [WCAG 2.2 AA Standards](https://www.w3.org/WAI/WCAG22/quickref/)
