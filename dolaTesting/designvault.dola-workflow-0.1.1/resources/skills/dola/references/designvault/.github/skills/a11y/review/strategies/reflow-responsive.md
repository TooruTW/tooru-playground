# 流動與響應式設計修復指南 (Reflow & Responsive Design Strategy)

## 概述

WCAG 2.5.4 要求內容應在 200% 縮放且 320px 寬度下無水平滾動。這是視力減弱使用者的關鍵需求。

---

## 問題 1：200% 縮放時水平滾動

**症狀**

- 用戶放大至 200% 後，頁面右側被切掉
- 需要水平滾動才能看完整內容

**根本原因常見案例**

```css
/* ❌ 固定寬度不響應 */
.container {
  width: 1200px; /* 200% 縮放 = 2400px，超過 1024px 窗口 */
  margin: 0 auto;
}

/* ❌ 不響應的 layout */
.row {
  display: flex;
  gap: 20px;
}

.card {
  width: 300px; /* 固定寬，多個卡片超出容器 */
  flex-shrink: 0; /* 不允許縮小 */
}
```

**修復方案 A：使用相對單位**

```css
/* ✅ 100% 寬度 + 內邊距 */
.container {
  width: 100%;
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 1rem; /* 給邊界喘息空間 */
}

/* ✅ 響應式卡片 */
.card-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 1rem;
}

.card {
  /* 寬度由 grid 控制，自動縮放 */
  min-width: 0; /* 允許內容溢出處理 */
}
```

**修復方案 B：Flexbox 彈性佈局**

```css
/* ✅ 卡片自動折行 */
.card-container {
  display: flex;
  flex-wrap: wrap;
  gap: 1rem;
}

.card {
  flex: 1 1 auto; /* 有彈性，最小至內容寬度 */
  min-width: 0; /* 允許內容縮小 */
}

@media (min-width: 768px) {
  .card {
    flex-basis: calc(50% - 0.5rem);
  }
}

@media (min-width: 1024px) {
  .card {
    flex-basis: calc(33.333% - 0.667rem);
  }
}
```

**修復方案 C：Media Query 換行**

```css
/* 手機 - 單欄 */
@media (max-width: 480px) {
  .two-column {
    display: block; /* 無左右並排 */
  }

  .two-column > * {
    width: 100%;
    margin-bottom: 1rem;
  }
}

/* 平板 - 雙欄 */
@media (min-width: 481px) and (max-width: 768px) {
  .two-column {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 1rem;
  }
}

/* 桌面 - 三欄 */
@media (min-width: 769px) {
  .two-column {
    display: grid;
    grid-template-columns: 1fr 1fr 1fr;
    gap: 2rem;
  }
}
```

---

## 問題 2：內容在 320px 寬度下當機

**症狀**

- 手機或 200% 縮放 + 320px 窗口時文字重疊
- 元件疊在一起，無法操作

**修復方案 A：堆棧式佈局**

```html
<!-- ❌ 錯誤：橫排沒 min-width 檢查 -->
<header>
  <nav>
    <a href="#">Home</a>
    <a href="#">Products</a>
    <a href="#">Contact</a>
    <a href="#">About</a>
  </nav>
</header>

<!-- ✅ 正確：手機堆棧，桌面橫排 -->
<header>
  <nav class="main-nav">
    <a href="#">Home</a>
    <a href="#">Products</a>
    <a href="#">Contact</a>
    <a href="#">About</a>
  </nav>
</header>

<style>
  .main-nav {
    display: flex;
    flex-direction: column; /* 手機堆棧 */
    gap: 0.5rem;
  }

  @media (min-width: 768px) {
    .main-nav {
      flex-direction: row; /* 桌面橫排 */
      gap: 1rem;
    }
  }
</style>
```

**修復方案 B：表格折行**

```html
<!-- ❌ 表格在手機不可用 -->
<table>
  <tr>
    <th>姓名</th>
    <th>Email</th>
    <th>電話</th>
    <th>地址</th>
  </tr>
  <tr>
    <td>張三</td>
    <td>zhangsan@example.com</td>
    <td>0912345678</td>
    <td>台北市中山區</td>
  </tr>
</table>

<!-- ✅ 響應式表格 -->
<table class="responsive-table">
  <thead>
    <tr>
      <th>姓名</th>
      <th>Email</th>
      <th>電話</th>
      <th>地址</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td data-label="姓名">張三</td>
      <td data-label="Email">zhangsan@example.com</td>
      <td data-label="電話">0912345678</td>
      <td data-label="地址">台北市中山區</td>
    </tr>
  </tbody>
</table>

<style>
  /* 手機：卡片式表格 */
  @media (max-width: 768px) {
    .responsive-table,
    .responsive-table thead,
    .responsive-table tbody,
    .responsive-table th,
    .responsive-table td,
    .responsive-table tr {
      display: block;
    }

    .responsive-table thead tr {
      display: none; /* 隱藏表頭行 */
    }

    .responsive-table tr {
      margin-bottom: 1rem;
      border: 1px solid #ddd;
      padding: 1rem;
    }

    .responsive-table td {
      display: flex;
      padding: 0.5rem 0;
    }

    .responsive-table td::before {
      content: attr(data-label);
      font-weight: bold;
      width: 120px;
      margin-right: 1rem;
    }
  }
</style>
```

---

## 問題 3：文字過小，無縮放能力

**症狀**

- 用戶設定系統字體放大，網站文字不變
- 用戶放大瀏覽器，排版混亂

**修復方案 A：使用相對字體單位**

```css
/* ❌ 固定 pixel */
body {
  font-size: 14px;
}

h1 {
  font-size: 32px;
}

/* ✅ 使用 rem (相對根元素) */
html {
  font-size: 16px; /* 預設瀏覽器尺寸 */
}

body {
  font-size: 1rem; /* 16px */
}

h1 {
  font-size: 2rem; /* 32px */
}

h2 {
  font-size: 1.5rem; /* 24px */
}

/* 使用者放大 200%: */
/* 根自動變 32px (16px × 2) */
/* 所有 rem 單位自動縮放 */
```

**修復方案 B：在 meta viewport 中允許縮放**

```html
<!-- ❌ 禁用縮放 -->
<meta
  name="viewport"
  content="width=device-width, initial-scale=1, user-scalable=no"
/>

<!-- ✅ 允許縮放 -->
<meta
  name="viewport"
  content="width=device-width, initial-scale=1, minimum-scale=1"
/>
```

---

## 問題 4：固定定位元件阻擋內容

**症狀**

- 固定導航欄、浮動聊天框等佔據大量空間
- 在小螢幕上遮蓋主要內容

**修復方案**

```html
<!-- ✅ 頂部導航不應固定佔據檢視窗高度 -->
<header style="position: sticky; top: 0; z-index: 1000;">
  <!-- 導航 -->
</header>

<main style="margin-top: 0;">
  <!-- sticky 不佔用 margin -->
  <!-- 主要內容 -->
</main>

<!-- ✅ 浮動元素應可關閉或最小化 -->
<div id="chat-widget" style="position: fixed; bottom: 2rem; right: 1rem;">
  <button type="button" aria-label="最小化聊天" data-action="minimize">_</button>
  <button type="button" aria-label="關閉聊天" data-action="close">×</button>
  <!-- 聊天內容 -->
</div>
```

**CSS 調整**

```css
/* 手機上使用 position: sticky (滾動黏著) */
@media (max-width: 768px) {
  header {
    position: sticky; /* 改用 sticky 代替 fixed */
    top: 0;
  }

  .chat-widget {
    position: relative; /* 手機改為相對定位 */
    margin: 1rem;
  }
}
```

---

## 問題 5：圖像無法響應縮放

**症狀**

- 大圖片在手機上超出邊界
- 200% 縮放時圖片溢出容器

**修復方案**

```html
<!-- ❌ 固定寬度圖片 -->
<img src="photo.jpg" width="800" height="600" />

<!-- ✅ 響應式圖片 -->
<img src="photo.jpg" alt="描述" style="max-width: 100%; height: auto;" />

<!-- ✅ 圖片容器限制 -->
<figure style="max-width: 100%; overflow: hidden;">
  <img
    src="photo.jpg"
    alt="描述"
    style="width: 100%; height: auto; display: block;"
  />
  <figcaption>圖片說明</figcaption>
</figure>
```

**CSS 最佳實踐**

```css
/* 全局圖片規則 */
img {
  max-width: 100%;
  height: auto;
  display: block; /* 移除 inline 額外間距 */
}

/* 背景圖片 */
.hero {
  background-image: url("hero.jpg");
  background-size: cover; /* 填滿容器 */
  background-position: center; /* 居中裁切 */
  aspect-ratio: 16 / 9; /* 保持長寬比 */
}
```

---

## 檢查清單

修復流動與響應式設計後，驗證以下項目：

- [ ] **100% 縮放** — 頁面正常顯示
- [ ] **120% 縮放** — 排版保持合理，無明顯當機
- [ ] **150% 縮放** — 元件仍可互動
- [ ] **200% 縮放** — 無水平滾動，所有內容垂直堆疊
- [ ] **320px 寬度** — 200% 縮放下無水平滾動
- [ ] **768px 及以上** — 多欄佈局無異常
- [ ] **圖片響應** — 圖片隨容器縮放
- [ ] **文字可讀** — 行高 ≥ 1.5，行長 45-75 字元
- [ ] **觸擊目標** — 所有按鈕 ≥ 44×44px（即使在小螢幕也是）
- [ ] **無水平滾動** — 在最小視窗寬度下測試

---

## 測試方法

### Chrome DevTools 測試

```
1. 打開 DevTools (F12)
2. 點擊「Device Toolbar」啟用裝置模擬
3. 選擇「Responsive」自訂尺寸
4. 設定寬度為 320px
5. 使用 Ctrl+Scroll 放大至 200%
6. 檢查是否有水平滾動
```

### Firefox 測試

```
Ctrl++ 或 Cmd++ 放大
Ctrl+0 重置
觀察排版變化
```

---

## 相關資源

- [WCAG 2.2 — Reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html)
- [MDN — Responsive Design](https://developer.mozilla.org/en-US/docs/Learn/CSS/CSS_layout/Responsive_Design)
- [CSS Tricks — A Complete Guide to Grid](https://css-tricks.com/snippets/css/complete-guide-grid/)
- [Apple Human Interface — Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility)
