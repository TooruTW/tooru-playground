# rwd-mobile-first-auditor — RWD / SEO 審查

切版完成後，檢查行動版和桐面版內容有沒有同步、Core Web Vitals 和 SEO 是否合規。

## 什麼時候用

設計完成交工程前，或 PR review 時。

## 給什麼材料

- 程式碼，或頁面功能描述

## 在 Copilot 裡說什麼

```
請審查這個頁面的 RWD 和 SEO 合規性
[貼上程式碼或描述頁面功能]
```

## 會拿到什麼

四層報告：行動版內容等價性、Core Web Vitals、結構化資料、SEO 稽核。

Mobile-First Indexing 是 Google 從 2018 年開始推行的核心搜尋演算法變革。簡單說：

**Google Crawler 現在優先使用手機版網站來索引與排名，而非桌面版。**

這意味著：
- 如果手機端缺少某些內容，SEO 排名會下降
- 如果手機端有錯誤或破損的佈局，整個頁面評分受影響
- 桌面端的「視覺優化」已不再是唯一優先

---

## 何時使用此 Skill？

✅ **最佳時機**
- 設計完成，交付工程團隊前
- 程式碼 PR Review 時
- 部署前的最終 SEO 審查
- 重新設計現有頁面時

❌ **不適合**
- 純 UI/UX 品味（用 `/defensive-design`）
- 程式邏輯 Bug 檢查（用 `/code-review`）
- 單純無障礙檢查（用 `/a11y`，但本 Skill 會檢查觸控目標）

---

## 快速工作流程

### 1. 提供輸入 (Choose One)

```bash
/rwd-mobile-first-auditor

我的電商首頁有以下功能：
- 搜尋欄 (fixed top)
- 分類導航 (collapsible)
- 產品網格 (3 欄)
- 圖片輪播
- 頁腳連結

請進行 Mobile-First Indexing 審計
```

或

```bash
/rwd-mobile-first-auditor <git-diff>

[貼上 Component 的代碼変更]
```

### 2. AI 執行四層審查

1. **Content Parity** — 檢查行動 ↔ 桌面內容是否同步
2. **Core Web Vitals** — 驗證性能指標
3. **Structured Data** — 確認 JSON-LD 完整性
4. **SEO Audit** — 稽核 HTML 標籤與連結

### 3. 取得報告

報告包含：
- ✅ 決策結論（Allow / Revise / Block）
- 📋 檢查清單與結果
- 🔴 優先度標記
- 💡 具體修復建議
- 📊 Core Web Vitals 指標

---

## 檔案結構

```
rwd-mobile-first-auditor/
├── SKILL.md                    ← 完整規範與檢查邏輯
├── SKILL.meta.yaml             ← 元數據
├── README.md                   ← 本文件
├── checklist/
│   ├── content-parity.md       ← 內容等價性檢查清單
│   ├── core-web-vitals.md      ← Core Web Vitals 檢查
│   ├── schema-structured-data.md ← JSON-LD 驗證
│   ├── seo-content-audit.md    ← SEO 內容稽核
│   └── responsive-breakpoints.md ← 斷點驗證
├── templates/
│   ├── mfi-audit-report.md     ← 審計報告範本
│   └── remediation-plan.md     ← 修復計畫範本
├── docs/
│   ├── mobile-first-principles.md ← Mobile-First 原則深入
│   ├── seo-parity-guide.md     ← SEO 等價性指南
│   ├── core-web-vitals-optimization.md ← CWV 優化詳解
│   ├── schema-implementation.md ← Schema.org 實作
│   └── common-violations.md    ← 常見違規與修復
├── examples/
│   ├── good-example-product.vue ← ✅ 好的例子
│   ├── bad-example-product.vue ← ❌ 不好的例子
│   └── BEFORE-AFTER.md         ← 對比分析
└── SETUP-FOR-OTHER-PROJECTS.md ← 在其他項目中使用本 Skill
```

---

## 核心概念速讀

### Content Parity（內容等價性）

**禁止在行動端隱藏邏輯內容！**

```vue
<!-- ❌ BAD: 行動端看不到導航連結 -->
<nav class="hidden sm:flex">
  <a href="/features">Features</a>
  <a href="/pricing">Pricing</a>
  <a href="/docs">Docs</a>
</nav>

<!-- ✅ GOOD: 所有斷點都有導航 -->
<nav>
  <details class="sm:open">
    <summary class="sm:hidden">Menu</summary>
    <a href="/features">Features</a>
    <a href="/pricing">Pricing</a>
    <a href="/docs">Docs</a>
  </details>
</nav>
```

---

### Core Web Vitals（核心網頁指標）

**優化 CLS / LCP / INP 是 MFI 的必要條件。**

```vue
<!-- ❌ BAD: 圖片無寬高，導致 CLS -->
<img src="photo.jpg" alt="Product" loading="lazy" />

<!-- ✅ GOOD: 預設寬高比，優化 LCP -->
<img 
  src="photo.jpg" 
  alt="Product"
  width="800"
  height="600"
  class="aspect-video"
  loading="lazy"
  fetchpriority="high"
/>
```

---

### Structured Data（結構化資料）

**告訴 Google 這頁是什麼內容，讓搜尋結果更豐富。**

```json
{
  "@context": "https://schema.org",
  "@type": "Product",
  "name": "Blue Jacket",
  "image": "photo.jpg",
  "price": "29.99",
  "ratingValue": "4.5",
  "ratingCount": "100"
}
```

---

## 決策矩陣

| 發現 | 優先度 | 決策 | Action |
|------|------|------|--------|
| 行動版隱藏了 H1 標題 | 🔴 High | ❌ Block | 必須修正 |
| LCP > 5s | 🔴 High | ❌ Block | 必須優化 |
| 按鈕 < 40px | 🟡 Medium | 🟡 Revise | 下周修正 |
| 缺少 schema.org/Article | 🟡 Medium | ⏸️ Defer | 可先合併，下周補 |
| 次要圖片未設 loading="lazy" | 🟢 Low | ✅ Allow | 可忽略 |

---

## 常見問題 (FAQ)

**Q: 我的設計已經是桌面優先，需要完全重做嗎？**

A: 不需要。遵循этот原則：
1. 保留桌面設計的美感
2. 檢查行動版是否有**邏輯內容**遺漏
3. 用 Accordion / Drawer 等隱喻組件，不要刪除
4. 優化圖片、觸控目標、性能

---

**Q: Core Web Vitals 和 Mobile-First Indexing 的關係？**

A: 密切相關。Google 將 Core Web Vitals 列為排名因素，而 MFI 優先索引手機版，所以：
- **手機版的 CWV 要好** → SEO 排名才會好
- **桌面版的 CWV 也重要** → 但不是主要排序因素

---

**Q: 我需要分別檢查每個 Tailwind 斷點嗎？**

A: 是的。檢查以下關鍵斷點：
- **sm (≥ 320px)**：最小手機
- **md (≥ 768px)**：平板
- **lg (≥ 1024px)**：筆電
- **xl / 2xl**：寬螢幕

重點是確保「無內容遺漏」和「無布局破損」。

---

## 相關 Skills

- **[/design-rules](../design-rules/)** — 設計系統硬規則、軟規則
- **[/defensive-design](../defensive-design/)** — UI 五態、Nielsen Heuristics
- **[/a11y](../a11y/)** — WCAG 2.2 AA 無障礙檢查
- **[/code-review](../code-review/)** — 程式碼品質審查（含 SEO HTML）

---

## 需要幫助嗎？

💬 提交 GitHub Issue 或在 Slack `#claude-design` 頻道提問。

