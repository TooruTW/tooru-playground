# 結構化資料驗證清單 (Schema.org & Structured Data)

**目的**：確保 JSON-LD 結構化資料完整，讓 Google 能在搜尋結果中顯示 Rich Snippets。

---

## 通用檢查

### JSON-LD 基礎

- [ ] **是否在 `<head>` 中包含 JSON-LD `<script>` 標籤？**
  ```html
  <!-- ✅ GOOD -->
  <script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@type": "Organization",
    "name": "Company Name",
    "url": "https://example.com"
  }
  </script>
  ```

- [ ] **是否使用正確的 `@context` 版本？**
  - ✅ `"https://schema.org"` (推薦)
  - ✅ `"http://schema.org"` (舊版但可用)
  - ❌ 避免使用非官方版本

- [ ] **JSON-LD 是否通過 Google 的 Structured Data 驗證工具？**
  - 使用：https://schema.org/validate/

### 行動端一致性

- [ ] **JSON-LD 在行動版與桌面版中是否相同？**
  - ✅ 兩版本應列出所有內容
  - ❌ 禁止：行動版刪除或縮減 JSON-LD

- [ ] **圖片 URL 在各斷點是否完全相同（即使解析度不同）？**
  - ✅ 使用響應式圖片，但 JSON-LD 中的 URL 應一致
  - ✅ 如果需要不同圖片，應提供最高品質版本

---

## 頁面類型特定檢查

### 首頁 (schema.org/Organization)

```json
{
  "@context": "https://schema.org",
  "@type": "Organization",
  "name": "Company Name",
  "url": "https://example.com",
  "logo": "https://example.com/logo.png",
  "contactPoint": {
    "@type": "ContactPoint",
    "contactType": "Customer Support",
    "telephone": "+1-XXX-XXX-XXXX"
  }
}
```

- [ ] **名稱、URL、Logo 是否完整？**
- [ ] **Logo 尺寸是否 ≥ 1200x630px？** (Rich Snippet 要求)
- [ ] **contactPoint 是否包含公司聯絡方式？**

### 文章頁 (schema.org/Article 或 schema.org/BlogPosting)

```json
{
  "@context": "https://schema.org",
  "@type": "BlogPosting",
  "headline": "Article Title",
  "author": {
    "@type": "Person",
    "name": "Author Name"
  },
  "datePublished": "2026-04-08T12:00:00Z",
  "dateModified": "2026-04-08T15:30:00Z",
  "image": {
    "@type": "ImageObject",
    "url": "https://example.com/image.jpg",
    "width": 1200,
    "height": 630
  },
  "description": "Article description (100-160 chars)"
}
```

- [ ] **headline 是否與 `<h1>` 一致？**
- [ ] **datePublished 與 dateModified 是否正確？** (ISO 8601 format)
- [ ] **image 尺寸是否 ≥ 1200x630px？**
- [ ] **description 是否 100-160 字元？**

### 產品頁 (schema.org/Product)

```json
{
  "@context": "https://schema.org",
  "@type": "Product",
  "name": "Product Name",
  "description": "Product description",
  "image": "https://example.com/product.jpg",
  "brand": {
    "@type": "Brand",
    "name": "Brand Name"
  },
  "offers": {
    "@type": "Offer",
    "availability": "https://schema.org/InStock",
    "price": "29.99",
    "priceCurrency": "USD"
  },
  "aggregateRating": {
    "@type": "AggregateRating",
    "ratingValue": "4.5",
    "ratingCount": "100"
  }
}
```

- [ ] **name、description、image 是否完整？**
- [ ] **price 與 priceCurrency 是否正確？** (不能只寫數字)
- [ ] **availability 是否使用正確的 schema 值？** (InStock / OutOfStock)
- [ ] **aggregateRating（若有）是否包含 ratingValue 和 ratingCount？**

### 麵包屑導航 (schema.org/BreadcrumbList)

```json
{
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  "itemListElement": [
    {
      "@type": "ListItem",
      "position": 1,
      "name": "Home",
      "item": "https://example.com"
    },
    {
      "@type": "ListItem",
      "position": 2,
      "name": "Products",
      "item": "https://example.com/products"
    },
    {
      "@type": "ListItem",
      "position": 3,
      "name": "Blue Jacket",
      "item": "https://example.com/products/jacket"
    }
  ]
}
```

- [ ] **position 是否連續遞增（1, 2, 3...）？**
- [ ] **所有 URL 是否完整（包含 domain）？**
- [ ] **\"item\" 對應的頁面是否實際存在？**

### 常見問題 (schema.org/FAQPage)

```json
{
  "@context": "https://schema.org",
  "@type": "FAQPage",
  "mainEntity": [
    {
      "@type": "Question",
      "name": "What is ...?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "The answer is ..."
      }
    }
  ]
}
```

- [ ] **每個 Question 是否都有 acceptedAnswer？**
- [ ] **answer 文字是否簡潔且資訊完整？** (Google 會取前 40 字)

---

## 驗證與測試

### Google 工具

1. **[Rich Results Test](https://search.google.com/test/rich-results)**
   - 貼上 URL，檢查是否有 Rich Snippet 錯誤

2. **[Structured Data Testing Tool](https://schema.org/validate/)**
   - 貼上 HTML 或 JSON-LD，驗證語法

3. **[Google Search Console](https://search.google.com/search-console/)**
   - 檢查「Rich Results」報告，看是否有驗證失敗

### 行動測試

```bash
# 1. 在行動模式下開啟頁面
Chrome DevTools → Ctrl+Shift+M

# 2. 新增書籤，分享到 Google Associate
# 3. 觀察搜尋結果預覽
```

---

## 常見錯誤

| 錯誤 | 原因 | 修復 |
|------|------|------|
| Missing required field "image" | 圖片未設定或 URL 無效 | 確保 image URL 完整且可訪問 |
| Image size too small | 圖片 < 1200x630px | 使用高解析度圖片 |
| Invalid datePublished | 格式錯誤（如 "April 8, 2026"） | 使用 ISO 8601 格式（2026-04-08T...） |
| Multiple mainEntity | 一個頁面多個 Article | 保留最主要的內容為 mainEntity |
| Rating without ratingCount | ratingCount 缺失 | 兩個欄位都需要 |

---

## 報告樣板

```markdown
### Structured Data Validation

| 頁面類型 | 應有結構 | 發現 | 結果 |
|--------|--------|------|------|
| 首頁 | Organization | ✅ 完整 | ✅ Pass |
| 文章 | Article | ⚠️ 缺 dateModified | 🟡 Revise |
| 產品 | Product | ✅ 完整含 Rating | ✅ Pass |
| 麵包屑 | BreadcrumbList | ✅ 完整 | ✅ Pass |

### 行動搜尋結果預覽

- 首頁 Rich Snippet: ✅ 顯示 Organization Logo 和名稱
- 文章頁 Rich Snippet: 🟡 顯示標題，但無發布日期（dateModified 缺失）
- 產品頁 Rich Snippet: ✅ 顯示圖片、價格、評分

**決策**: 🟡 Revise — 文章頁需補充 dateModified，否則無法顯示完整 Rich Snippet
```

