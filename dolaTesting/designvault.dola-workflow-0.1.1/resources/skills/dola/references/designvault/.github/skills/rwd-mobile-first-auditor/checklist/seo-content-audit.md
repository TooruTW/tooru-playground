# SEO 內容稽核清單 (SEO Content Audit)

**目的**：確保 HTML 標籤、連結、內容在行動版與桌面版一致，符合 Google MFI 標準。

---

## A. HTML 標籤完整性

### 標題標籤 (H1-H6)

- [ ] **每個頁面是否只有 1 個 `<h1>` 標籤？**
  - ✅ 正確：頁面主要題目用 H1（SEO 權重最高）
  - ❌ 錯誤：多個 H1（Google 無法判定主題）或無 H1（頁面優先度不清）

- [ ] **H1 標籤是否與頁面主題相符？**
  - ✅ 例：文章頁 H1 應是文章標題
  - ✅ 例：產品頁 H1 應是產品名稱
  - ❌ 不應是：「歡迎來到我們的網站」

- [ ] **H2-H6 標籤是否遵循邏輯順序？**
  - ✅ H1 → H2 → H3（邏輯遞進，不跳級）
  - ❌ H1 → H3（跳過 H2）或 H2 → H1（逆向）

- [ ] **標籤階層是否在行動版與桌面版一致？**
  - ❌ 禁止：`<h2 class="md:h3">`（語意破壞）
  - ✅ 正確：始終使用 H2，只改 `text-size` 或 `text-xl`

### 段落與文字語意

- [ ] **是否過度使用 `<span>` 或 `<div>` 替代語意標籤？**
  - ✅ 使用 `<strong>` 代替 `<span class="bold">`
  - ✅ 使用 `<em>` 代替 `<span class="italic">`
  - ❌ 避免：`<div class="bold">Important</div>`

- [ ] **列表是否使用 `<ul>` / `<ol>` 而非段落 + 換行？**
  - ✅ 項目列表應用 `<ul><li>`
  - ❌ 避免：`<p>1. Item<br/>2. Item</p>`

- [ ] **引用是否使用 `<blockquote>` 標籤？**
  - ✅ 引用他人內容用 `<blockquote>`
  - ❌ 避免：`<p class="quote">...</p>`

---

## B. 內容品質與可讀性

### 行長與版面佈局

- [ ] **文字行長是否控制在 50-75 字元（中文 25-37 字）？**
  - 測試方法：使用 max-width 限制（推薦 900px 於 1600px 螢幕）
  - ✅ 例：`<article class="max-w-[900px] mx-auto">`

- [ ] **行高是否 ≥ 1.5？**
  - ✅ 推薦 1.5-1.8 用於長篇閱讀
  - ✅ Tailwind: `leading-relaxed` 或 `leading-loose`

- [ ] **字體大小是否在行動端 ≥ 12px，桌面端 ≥ 14px？**
  - ✅ 主文本：14-16px（桌面）, 12-14px（行動）
  - ✅ 標題：應更大（H1 ≥ 24px, H2 ≥ 20px）

### 對比度與色彩

- [ ] **文字對背景對比度是否 ≥ 4.5:1（WCAG AA）？**
  - 工具：https://webaim.org/resources/contrastchecker/
  - ✅ 深灰文字 (#333) 在白背景上：✅ Pass
  - ❌ 淺灰文字 (#999) 在淺灰背景上：❌ Fail

- [ ] **行動端的對比度是否與桌面端相同？**
  - ❌ 禁止：行動版使用淡色文字（視覺面積小更難讀）

---

## C. 連結與導航

### 內部連結

- [ ] **重要頁面（如主產品頁、關鍵服務）是否都有內部連結指向？**
  - ✅ 新文章應從首頁或分類頁連結
  - ✅ 相關文章應互相連結

- [ ] **連結文字是否具描述性？**
  - ✅ `<a href="...">瞭解更多關於我們的定價方案</a>`
  - ❌ `<a href="...">按這裡</a>` 或 `<a href="...">更多</a>`

- [ ] **連結是否在行動版與桌面版都可訪問？**
  - ✅ 主導航在行動版應用漢堡選單或摺疊
  - ❌ 禁止：行動版隱藏重要連結

### 外部連結

- [ ] **外部連結是否使用 `rel="noopener noreferrer"`？**
  ```html
  <!-- ✅ GOOD: 安全性與 SEO -->
  <a href="https://external.com" rel="noopener noreferrer" target="_blank">
    External Site
  </a>
  ```

- [ ] **是否過度使用 nofollow？**
  - ✅ 用於廣告、贊助連結
  - ❌ 不應對內部連結或編輯推薦使用

---

## D. 圖片與媒體 SEO

### 圖片標籤

- [ ] **所有圖片是否都有 `alt` 屬性？**
  ```html
  <!-- ✅ GOOD -->
  <img src="product.jpg" alt="Blue Jacket - Size M" />
  
  <!-- ❌ BAD -->
  <img src="product.jpg" alt="" />  <!-- 空 alt -->
  <img src="product.jpg" />          <!-- 無 alt -->
  ```

- [ ] **alt 文字是否簡潔且具描述性（100 字以內）？**
  - ✅ `alt="Blue organic cotton t-shirt with logo"`
  - ❌ `alt="image"` 或 `alt="t-shirt-blue-2024-sale.jpg"`（檔案名）

- [ ] **圖片是否使用原生 HTML 而非 CSS background？**
  - ✅ 使用 `<img>` 讓 Googlebot 能爬取
  - ❌ 避免：`<div style="background: url(...)">`（Googlebot 可能忽略）

### 影片與多媒體

- [ ] **影片是否設定 sitemap 或結構化資料？**
  ```json
  {
    "@type": "VideoObject",
    "name": "Video Title",
    "description": "Video description",
    "thumbnailUrl": "https://example.com/thumb.jpg",
    "uploadDate": "2026-04-08T12:00:00Z",
    "duration": "PT5M30S"
  }
  ```

- [ ] **嵌入的 iframe 是否有適當標題（accessibility + SEO）？**
  ```html
  <!-- ✅ GOOD -->
  <iframe title="YouTube Video: Product Demo" src="..."></iframe>
  ```

---

## E. 聯頻範圍 (Canonical & Locale)

### Canonical 標籤

- [ ] **是否設定 Canonical 標籤防止重複內容？**
  ```html
  <!-- ✅ GOOD: 自行指定 Canonical -->
  <link rel="canonical" href="https://example.com/article" />
  ```

- [ ] **Canonical 是否指向最終商品頁（非參數版本）？**
  - ✅ `example.com/product` ← Canonical
  - ❌ 不應指向 `example.com/product?utm_source=...`

### 多語言/地域

- [ ] **多語言網站是否使用 hreflang？**
  ```html
  <!-- ✅ GOOD: 告訴 Google 各語言版本 -->
  <link rel="alternate" hreflang="en" href="https://example.com/en/" />
  <link rel="alternate" hreflang="zh-TW" href="https://example.com/zh-tw/" />
  <link rel="alternate" hreflang="x-default" href="https://example.com/" />
  ```

- [ ] **是否為台灣市場設定 `hreflang="zh-TW"`？**
  - ✅ 使用 `zh-TW` 表示繁體中文（台灣）
  - ❌ 避免 `zh` (模糊) 或 `zh-Hans` (簡體)

---

## F. 行動端特定檢查

### 視口設定

- [ ] **是否在 `<head>` 設定 viewport meta tag？**
  ```html
  <!-- ✅ GOOD -->
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  
  <!-- ❌ BAD -->
  <meta name="viewport" content="width=1200px">  <!-- 固定寬度 -->
  ```

- [ ] **是否禁用用戶放大？**
  - ❌ 禁止：`user-scalable=no`（可訪問性問題）
  - ✅ 允許：預設行為（用戶可縮放）

### 行動特定佈局

- [ ] **是否有行動專用元素或設計（如漢堡選單）？**
  - ✅ 漢堡選單在 < md 時顯示
  - ✅ 所有內容應仍可訪問

---

## 檢查工具

```bash
# 1. Google Search Console 檢查覆蓋率與索引
https://search.google.com/search-console/

# 2. Lighthouse SEO 審計
npm install -g lighthouse
lighthouse https://example.com --view

# 3. SEO 檢查工具
https://www.seobility.net/
https://www.semrush.com/
```

---

## 報告樣板

```markdown
### SEO Content Audit

| 項目 | 行動版 | 桌面版 | 結果 |
|------|--------|--------|------|
| H1 標籤 (唯一) | ✅ 有 | ✅ 有 | ✅ Pass |
| 標題階層 | ✅ H1→H2→H3 | ✅ H1→H2→H3 | ✅ Pass |
| 行長 | ✅ ~30 字 | ✅ ~60 字 | ✅ Pass |
| 對比度 | ✅ 4.8:1 | ✅ 4.8:1 | ✅ Pass |
| 圖片 alt 文字 | ✅ 有 | ✅ 有 | ✅ Pass |
| 內部連結 | ✅ 完整 | ✅ 完整 | ✅ Pass |

### 特殊發現

🟢 **Low Priority**:
- 部分圖片檔案名可更具描述性（如 hero-banner.jpg → hero-blue-jacket.jpg）

**決策**: ✅ Pass — SEO 內容審計符合 MFI 標準
```

