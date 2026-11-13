# Mobile-First Indexing 原則深入解讀

**Version**: 2.0  
**Updated**: 2026-04-08

> **Quick Note**: 本文檔適合想深入理解 Mobile-First Indexing 為何重要的技術領導者、設計師。如只想快速檢查，參考 [../SKILL.md](../SKILL.md) 或 [../README.md](../README.md)。

---

## 為什麼 Mobile-First Indexing 至關重要？

### 背景變化 (2018-2026)

| 時期 | Google 索引策略 | 開發者影響 |
|------|----------------|----------|
| **2000-2018** | Desktop-first | 設計師優先考慮桌面，行動版是「縮小版」 |
| **2018-2025** | Mobile-first 過度期 | 新網站採用 Mobile-first，舊站改版 |
| **2025-present** | Mobile-first 標準 | **行動版是索引源，桌面變「增強版」** |

**現況 (2026)**：
- Google Crawler 優先爬取行動版 HTML
- 行動版 Core Web Vitals 影響排名
- 行動版缺少的內容完全不會被索引

---

## 三個核心原則

### 原則 1：內容等價性 (Content Parity)

**定義**: 行動版和桌面版應呈現相同的邏輯內容。

**違反範例 ❌**:
```html
<!-- 桌面版有 -->
<nav class="hidden sm:block">
  <a href="/api">API 文檔</a>
</nav>

<!-- 行動版沒有 -->
<!-- 結果: Google 無法索引 /api，該頁面排名下降 -->
```

**為什麼違反**: 
- Google Crawler 以行動版為主
- 看不見的連結 → 連結頁面無法被索引 → 連結頁面排名 ⬇️

**修復方案**:
```html
<!-- 所有斷點都能訪問 -->
<nav>
  <details class="sm:open">
    <summary class="sm:hidden">Menu</summary>
    <a href="/api">API 文檔</a>
  </details>
</nav>
```

---

### 原則 2：性能優化 (Performance Optimization)

**定義**: Core Web Vitals 直接影響 Google 排名。

**三個關鍵指標**:

| 指標 | 好 | 需改善 | 差 |
|------|-------|--------|-----|
| **CLS** | < 0.1 | 0.1-0.25 | > 0.25 |
| **LCP** | < 2.5s | 2.5-4s | > 4s |
| **INP** | < 200ms | 200-500ms | > 500ms |

**CLS (Cumulative Layout Shift) 範例**:

```html
<!-- ❌ 導致 CLS -->
<img src="photo.jpg" />  <!-- 圖片載入前無高度 -->
<!-- 頁面突然跳動，CLS = 0.35 ❌ -->

<!-- ✅ 防止 CLS -->
<img 
  src="photo.jpg" 
  width="800"      <!-- 告訴瀏覽器寬度 -->
  height="600"     <!-- 告訴瀏覽器高度 -->
  class="aspect-video"  <!-- 備用寬高比 -->
/>
<!-- CLS = 0.05 ✅ -->
```

**為什麼重要**:
- CLS > 0.25 的頁面會被 Google 標記為「差的頁面體驗」
- 差的頁面體驗直接降低排名

---

### 原則 3：結構化資料 (Structured Data)

**定義**: 告訴 Google 你的內容是什麼，讓搜尋引擎能在結果中呈現 Rich Snippet。

**無結構化資料範例 ❌**:
```
搜尋結果:
┌─────────────────────┐
│ 我的超讚文章標題    │ ← 只有標題
│ 我的超讚文章標題... │ ← 沒有發布日期、作者、圖片
└─────────────────────┘
```

**有結構化資料範例 ✅**:
```
搜尋結果:
┌────────────────────────────────────┐
│ [圖片] 我的超讚文章標題             │ ← 顯示圖片
│ By 作者名 • 2026-04-08              │ ← 顯示作者 + 日期
│ 文章摘要，前 160 字...              │ ← 顯示摘要
│ ⭐ 4.5 (100 評論)                    │ ← 顯示評分
└────────────────────────────────────┘
```

**為什麼重要**:
- Rich Snippet CTR (點擊率) 高 30-50%
- 搜尋結果更引人注目 = 流量增加

---

## Mobile-First 的五層理解

### 層級 1：設計思維

**從行動先開始**

```
❌ 錯誤順序: 設計桌面 → 縮小成行動
✅ 正確順序: 設計行動 → 擴展成桌面
```

**原因**: 
- 行動裝置限制最多（螢幕小、網速慢）
- 在限制條件下設計出的方案，必然可以擴展到桌面
- 反之不成立

### 層級 2：內容架構

**確保行動端的內容邏輯**

```html
行動端 (SM): 
✅ 單欄 + 按序呈現所有內容

桌面端 (LG+): 
✅ 多欄 + 側邊欄 (但內容相同)
```

### 層級 3：視覺設計

**行動優先的視覺階層**

```
行動版:
- 按鈕: 44x44px (必須)
- 字體: 12px (最小)
- 行高: 1.6 (可讀)

桌面版:
- 按鈕: 可放大到 48-56px
- 字體: 可放大到 14-16px
- 行長: 限制在 900px (Calm UI)
```

### 層級 4：技術實現

**Tailwind 中的實踐**

```vue
<!-- 🔴 錯誤: 桌面優先 -->
<div class="grid grid-cols-3 sm:grid-cols-1">
  <!-- 桌面預設 3 欄，然後在 sm 時改為 1 欄 -->
  <!-- 這違反 Mobile-First 邏輯 -->
</div>

<!-- ✅ 正確: 行動優先 -->
<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
  <!-- 行動預設 1 欄，md 改 2 欄，lg 改 3 欄 -->
  <!-- 這是 Mobile-First 的正確模式 -->
</div>
```

### 層級 5：性能壓力測試

**在真實行動網速下測試**

```bash
# 使用 Chrome DevTools 的 "Throttling"
1. 打開 DevTools (F12)
2. 選 Network 標籤
3. 選 "Slow 4G" 或 "Fast 3G"
4. 重新加載並觀察：
   - ⏱️ 首屏時間 (LCP)
   - 🎯 互動延遲 (INP)
   - 💬 視覺完整度
```

---

## 常見誤解

### 誤解 #1：「行動優先 = 去掉桌面功能」

**真相**:
```
行動優先 ≠ 設備功能差異
行動優先 = 內容策略優化

❌ 不應該: 隱藏行動端的功能
✅ 應該是: 用不同方式呈現（如摺疊、Drawer）
```

### 誤解 #2：「只要行動版好看就行」

**真相**:
```
行動優先索引 ≠ 只優化行動版
行動優先索引 = 行動版是基線，桌面版是增強

❌ 不應該: 忽視桌面版設計
✅ 應該是: 確保行動版完整，桌面版增強體驗
```

### 誤解 #3：「Core Web Vitals 只影響行動版排名」

**真相**:
```
CWV 在 MFI 時代影響全局排名

Google 權重分佈:
- 行動版 CWV: 70% (主要索引源)
- 桌面版 CWV: 30% (次要)
- 內容品質: 同等重要
```

---

## 實作檢查清單

### 在設計階段

- [ ] 先設計行動版 (sm: 320-640px)
- [ ] 所有內容在行動版完整可見（不隱藏）
- [ ] 按鈕 ≥ 44x44px
- [ ] 字體 ≥ 12px
- [ ] 再擴展到平板 (md/lg)
- [ ] 最後設計桌面 (xl/2xl)，但行長限制在 900px

### 在開發階段

- [ ] 所有 `<img>` 使用 width/height + aspect-ratio
- [ ] 首屏圖片使用 fetchpriority="high"
- [ ] 非首屏圖片使用 loading="lazy"
- [ ] 使用 srcset 提供響應式圖片
- [ ] 關鍵 CSS 內嵌，非關鍵 CSS 延遲載入
- [ ] 表格改為卡片格式（行動版）
- [ ] 複雜導航改為摺疊/Drawer（行動版）

### 在測試階段

- [ ] 在 Slow 4G 下測試 LCP < 2.5s
- [ ] 檢查 CLS < 0.1
- [ ] 驗證所有觸控目標 ≥ 44x44px
- [ ] 執行 Google PageSpeed Insights
- [ ] 通過 Google Rich Results Test
- [ ] 在各斷點檢查無 layout shift

---

## 相關資源

- **[Google 官方指南](https://developers.google.com/search/mobile-first-indexing)**
- **[Web Vitals](https://web.dev/vitals/)**
- **[RWD Mobile-First Auditor Skill](../SKILL.md)**

