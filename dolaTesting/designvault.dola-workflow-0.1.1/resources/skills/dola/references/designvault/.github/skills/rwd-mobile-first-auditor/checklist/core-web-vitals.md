# Core Web Vitals 優化檢查清單 (Core Web Vitals Optimization)

**背景**：Google 將 Core Web Vitals 列為排名因素。MFI 環境下，**行動版的 CWV 特別重要**。

---

## A. CLS (Cumulative Layout Shift) — 累積佈局偏移

**良好標準**: CLS < 0.1 | **不合格**: CLS > 0.25

### 圖片尺寸與寬高比

- [ ] **所有 `<img>` 標籤是否設定 width / height？**
  ```vue
  <!-- ❌ BAD -->
  <img src="photo.jpg" alt="Product" />
  
  <!-- ✅ GOOD -->
  <img src="photo.jpg" alt="Product" width="800" height="600" />
  ```

- [ ] **是否使用 CSS aspect-ratio 或 Tailwind aspect-* 預定寬高比？**
  ```vue
  <!-- ✅ GOOD -->
  <img src="photo.jpg" class="aspect-video w-full h-auto" />
  ```

- [ ] **背景圖片是否使用 `background-size: cover` 而非 `contain`？**
  - ✅ `cover` 通常更穩定（不會露底色）
  - ❌ `contain` 可能導致佈局偏移（高度不定）

### 字型載入

- [ ] **是否使用 `font-display: swap` 避免 FOIT（Flash of Invisible Text）？**
  ```css
  @font-face {
    font-family: 'CustomFont';
    font-display: swap;  /* ✅ GOOD */
  }
  ```

- [ ] **Webfonts 是否載入時導致文字重排？**
  - ✅ 使用 `font-display: swap` 或 `optional`
  - ❌ 禁止 `font-display: auto`（預設，可能閃爍）

### 廣告、iframe、動態內容

- [ ] **廣告容器是否預設寬高？**
  ```html
  <!-- ❌ BAD: 廣告載入導致 CLS -->
  <div id="ad-container"></div>
  
  <!-- ✅ GOOD: 預留空間 -->
  <div id="ad-container" style="width: 300px; height: 250px;"></div>
  ```

- [ ] **YouTube iframe 是否使用 aspect-ratio 容器？**
  ```vue
  <!-- ✅ GOOD -->
  <div class="aspect-video">
    <iframe src="youtube.com/..." class="w-full h-full"></iframe>
  </div>
  ```

- [ ] **彈出式對話框 / Modal 是否在載入前預留空間？**
  - ✅ Modal 應在 HTML 中預留（display: none），避免晚期跳出
  - ❌ 禁止：動態注入 Modal 導致突然偏移

### 通知、Toast、動態元素

- [ ] **Toast 通知是否導致佈局偏移？**
  - ✅ Toast 應使用 fixed / position: fixed，不影響流
  - ❌ 禁止：Toast 推開頁面內容

---

## B. LCP (Largest Contentful Paint) — 最大內容繪製

**良好標準**: LCP < 2.5s | **需要改善**: 2.5s - 4s | **不合格**: > 4s

### 首屏圖片優化

- [ ] **首屏主圖（Hero Image）是否禁用 `loading="lazy"`？**
  ```vue
  <!-- ❌ BAD: 首屏圖片延遲載入 -->
  <img src="hero.jpg" loading="lazy" />
  
  <!-- ✅ GOOD: 首屏圖片立即載入 -->
  <img src="hero.jpg" loading="eager" fetchpriority="high" />
  ```

- [ ] **LCP 圖片是否設定 `fetchpriority="high"`？**
  - ✅ 告訴瀏覽器優先載入此圖片
  - ❌ 禁止：不指定優先度，瀏覽器隨意排序

- [ ] **首屏圖片是否已優化（壓縮、適當格式）？**
  - ✅ 建議使用 WebP（更小）或 JPEG（兼容性）
  - ✅ 檔案大小應 < 200KB（行動寬頻下）

### 非首屏圖片

- [ ] **非首屏圖片是否使用 `loading="lazy"`？**
  ```vue
  <!-- ✅ GOOD: 非首屏圖片延遲載入 -->
  <img src="below-fold.jpg" loading="lazy" />
  ```

### 關鍵 CSS 與阻塞性資源

- [ ] **是否內嵌關鍵 CSS（Critical CSS）？**
  ```html
  <!-- ✅ GOOD: 首屏樣式內嵌 -->
  <style>
    /* 首屏必要的 CSS (< 14KB) */
    body { ... }
    .hero { ... }
  </style>
  <link rel="stylesheet" href="non-critical.css">
  ```

- [ ] **是否移除阻塞性 JavaScript？**
  ```html
  <!-- ❌ BAD: 阻塞解析 -->
  <script src="analytics.js"></script>
  
  <!-- ✅ GOOD: 非同步載入 -->
  <script async src="analytics.js"></script>
  <script defer src="app.js"></script>
  ```

---

## C. FID / INP (First Input Delay / Interaction to Next Paint)

**良好標準**: FID < 100ms / INP < 200ms | **不合格**: > 300ms

### 觸控目標尺寸

- [ ] **所有按鈕、連結尺寸是否 ≥ 44x44px？**
  ```vue
  <!-- ❌ BAD -->
  <button class="px-2 py-1 text-xs">Small</button>  <!-- 可能 < 40px -->
  
  <!-- ✅ GOOD -->
  <button class="w-11 h-11 text-sm">Normal</button>  <!-- 44x44px = 11*4px -->
  ```

- [ ] **相鄰互動元素間距是否 ≥ 8px？**
  ```vue
  <!-- ❌ BAD: 按鈕太擠 -->
  <button class="px-2">Share</button>
  <button class="px-2">Like</button>
  
  <!-- ✅ GOOD: 間距足夠 -->
  <button class="px-4">Share</button>
  <button class="px-4 ml-2">Like</button>
  ```

### 互動反饋

- [ ] **按鈕點擊時是否有視覺反饋（顏色變化、陰影、動畫）？**
  - ✅ 應在 100ms 內起始反饋
  - ❌ 禁止：無反饋（用戶不知道有沒有按到）

- [ ] **表單輸入時是否即時驗證並反饋？**
  - ✅ Email 欄失焦時立即驗證
  - ❌ 禁止：延遲驗證（> 500ms）

### 長列表與虛擬滾動

- [ ] **長列表（> 100 項）是否使用虛擬滾動？**
  - ✅ 只渲染可見項（減少 DOM，降低 INP）
  - ❌ 禁止：一次性載入 1000 項

---

## D. 其他性能檢查

### 圖片響應式格式與 srcset

- [ ] **首屏圖片是否提供 WebP 格式（支援時）？**
  ```html
  <!-- ✅ GOOD: 使用 <picture> 提供最佳格式 -->
  <picture>
    <source srcset="hero.webp" type="image/webp">
    <source srcset="hero.jpg" type="image/jpeg">
    <img src="hero.jpg" alt="Hero" loading="eager" fetchpriority="high">
  </picture>
  ```

- [ ] **圖片是否設定 srcset 以適應不同螢幕寬度？**
  ```html
  <!-- ✅ GOOD -->
  <img 
    src="photo.jpg"
    srcset="photo-320w.jpg 320w, photo-640w.jpg 640w, photo.jpg 1200w"
    sizes="(max-width: 640px) 320px, 640px"
  />
  ```

### 快取策略

- [ ] **靜態資源是否設定長期快取（> 1 年）？**
  - ✅ `Cache-Control: max-age=31536000` 用於有 hash 的檔案
  - ❌ 禁止：所有資源都設 no-cache

---

## 檢查方法

### 自動化工具

```bash
# 使用 Google PageSpeed Insights
# https://pagespeed.web.dev/

# 或本地測試
npm install -g lighthouse

lighthouse https://your-site.com --output=json
```

### 手動檢查

1. **開啟 DevTools → Network 標籤**
2. **設置為「Slow 3G」或「4G」**
3. **載入頁面，觀察**：
   - ⏱️ Hero 圖片何時就緒（應 < 2.5s）
   - 🎯 第一個互動（按鈕、連結）何時響應（應 < 100ms）
4. **開啟 Performance 標籤**：
   - 🔍 查看 CLS 指標
   - 🔍 查看 LCP 元素（應是圖片或大文字）

---

## 報告樣板

```markdown
### Core Web Vitals Check

| 指標 | 目前值 | 標準值 | 結果 |
|------|--------|--------|------|
| CLS | 0.08 | < 0.1 | ✅ Good |
| LCP | 2.3s | < 2.5s | ✅ Good |
| INP | 140ms | < 200ms | ✅ Good |

### 發現與建議

🔴 **High Priority**:
- Hero 圖片未設 fetchpriority="high" → 建議設定以加速 LCP

🟡 **Medium Priority**:
- 部分非首屏圖片未設 loading="lazy" → 建議補充

🟢 **Low Priority**:
- 所有按鈕符合 44x44px 標準

**決策**: ✅ Allow — Core Web Vitals 符合良好標準
```

