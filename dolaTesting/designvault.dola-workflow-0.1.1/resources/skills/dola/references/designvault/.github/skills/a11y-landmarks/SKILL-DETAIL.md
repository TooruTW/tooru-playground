---
name: a11y-landmarks
description: |
  掃描目標專案目錄，依 WCAG 2.2 AA 標準自動注入無障礙定位點（導盲磚）、
  語意 HTML landmark 與 accesskey（u/c/z）。
license: MIT
caller: la-implementer
metadata:
  author: Anonymous
  version: "1.0"
---

# a11y-landmarks — 無障礙定位點注入器

## Interface

**Inputs:**

- `projectPath` (`string`, required): 目標專案目錄路徑
- `dryRun` (`boolean`, optional): true 表示僅模擬，不修改檔案 (預設: false)
- `level` (`string`, optional): "A" | "AA" (預設: "AA")

**Outputs:**

- `filesModified` (`array`): 修改的檔案清單
- `landmarksAdded` (`number`): 新增的 landmark 數量
- `accesskeysAdded` (`array`): 新增的 accesskey (u/c/z)
- `summary` (`string`): 執行摘要

**Preconditions:**

- 目標目錄包含 HTML 或 Vue 檔案
- 使用者有寫入權限

---

## 快速開始

```
/a11y-landmarks /path/to/your/project
/a11y-landmarks /path/to/your/project --dry-run   # 僅顯示計畫，不修改
/a11y-landmarks /path/to/your/project --level AA  # 指定合規等級（預設 AA）
```

---

## 執行流程

```
Step 0: 確認目標目錄
  └─ 使用者提供路徑 → 驗證目錄存在且有讀寫權限

Step 1: 掃描目標目錄
  └─ 找出所有 HTML / Vue / Nunjucks 檔案
  └─ 識別「全域 layout 檔案」（含 <body> 或 layout 根元素的檔案）
  └─ 識別「頁面檔案」（含 <main> 潛在位置的檔案）

Step 2: 分析現有結構
  └─ 是否已有 <header> / <main> / <nav> / <footer> 語意元素
  └─ 是否已有 accesskey 定位點
  └─ 是否已有 visually-hidden / sr-only CSS class
  └─ 是否已有 SkipNav 元件（Vue 專案）

Step 3: 規劃注入點
  └─ 標記三個 accesskey 定位點的插入位置（u / c / z）
  └─ 標記需要補充 role / aria-label 的容器
  └─ 列出 <div> 可替換為語意元素的位置

Step 4: 確認後執行
  └─ --dry-run 模式：僅顯示計畫清單，不修改
  └─ 正式模式：逐一修改，每個檔案修改後顯示 diff 摘要

Step 5: 產出說明
  └─ 列出已修改的檔案
  └─ 如有 Sitemap 頁，插入「無障礙快速鍵說明」段落
  └─ 提示下一步：執行 /a11y 驗證
```

---

## 三個必要 Accesskey 定位點（台灣無障礙標準）

依台灣《網站無障礙規範》，每個頁面必須在對應區域的**起始處**放置三個定位點連結：

### 放置規則

| 定位點     | Accesskey | 放置位置                  | id            |
| ---------- | --------- | ------------------------- | ------------- |
| 上方選單區 | `u`       | `<header>` **內部最前面** | `u`           |
| 主要內容區 | `c`       | `<main>` **內部最前面**   | `accesskey_c` |
| 頁尾資訊區 | `z`       | `<footer>` **內部最前面** | `z`           |

> ⚠️ **重要**：三個定位點（:::1、:::2、:::3）均須放在對應區塊**內部最前面**，以確保定位點位於正確的語意區域內。

```html
<!-- 1. Skip Link：body 開頭第一個連結，Tab 鍵第一次觸發即顯示 -->
<a class="skip-link" href="#main-content">跳至主要內容</a>

<header>
  <!-- 定位點 U：放在 header 內部最前面 -->
  <a
    id="u"
    href="#u"
    name="u"
    accesskey="u"
    class="accesskey visually-hidden"
    title="上方選單區導盲磚"
    >:::1</a
  >
  <!-- ... 導覽列內容 ... -->
</header>

<!-- tabindex="-1"：skip-link 的 href="#main-content" 需要此屬性才能讓瀏覽器聚焦非互動元素 -->
<main id="main-content" role="main" tabindex="-1">
  <!-- 定位點 C：放在 main 內部最前面 -->
  <a
    id="accesskey_c"
    href="#accesskey_c"
    accesskey="c"
    class="accesskey visually-hidden"
    title="中間主要內容區，此區塊呈現網頁的網頁內容"
    >:::2</a
  >
  <!-- ... 主要內容 ... -->
</main>

<footer role="contentinfo">
  <!-- 定位點 Z：放在 <footer> 內部最前面 -->
  <a
    id="z"
    href="#z"
    name="z"
    accesskey="z"
    class="accesskey visually-hidden"
    title="頁尾網站資訊"
    >:::3</a
  >
  <!-- ... 頁尾內容 ... -->
</footer>
```

### 瀏覽器快速鍵對照

| 快速鍵     | Chrome / Edge | Firefox       | Safari (Mac) |
| ---------- | ------------- | ------------- | ------------ |
| 上方選單區 | `Alt+U`       | `Shift+Alt+U` | `Ctrl+Alt+U` |
| 主要內容區 | `Alt+C`       | `Shift+Alt+C` | `Ctrl+Alt+C` |
| 頁尾資訊區 | `Alt+Z`       | `Shift+Alt+Z` | `Ctrl+Alt+Z` |

---

## 必要 CSS（若專案尚未定義）

若目標專案未使用 Tailwind CSS，注入以下 CSS：

```css
/* Skip Link（第一個 Tab 觸發，fixed 浮現左上角） */
.skip-link {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
.skip-link:focus,
.skip-link:focus-visible {
  position: fixed; /* ← 必須是 fixed，不能是 static */
  top: 0;
  left: 0;
  width: auto;
  height: auto;
  padding: 0.5rem 1rem;
  margin: 0;
  overflow: visible;
  clip: auto;
  white-space: normal;
  background: #1d4ed8; /* 替換為專案主色 */
  color: #fff;
  font-size: 1rem;
  font-weight: 600;
  z-index: 9999;
  text-decoration: none;
  border-radius: 0 0 6px 0;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
}

/* 台灣定位點（:::）— 視覺隱藏，鍵盤可及 */
#u,
#accesskey_c,
#z {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
#u:focus,
#accesskey_c:focus,
#z:focus,
#u:focus-visible,
#accesskey_c:focus-visible,
#z:focus-visible {
  position: static;
  width: auto;
  height: auto;
  overflow: visible;
  clip: auto;
  white-space: normal;
  padding: 0.25rem 0.75rem;
  background: #333;
  color: #fff;
  font-size: 0.875rem;
  z-index: 9999;
  text-decoration: none;
}
```

> ⚠️ **常見錯誤**：`.skip-link:focus` 若設為 `position: static`，元素插入文件流會推擠版面，且在不同頁面位置不穩定。必須使用 `position: fixed`。

若專案使用 **Tailwind CSS**，改用 utility class：

```html
<a
  href="#main-content"
  class="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2
          focus:z-50 focus:px-4 focus:py-2 focus:bg-blue-700 focus:text-white
          focus:rounded-md focus:text-sm focus:font-semibold"
>
  跳至主要內容
</a>
```

---

## ARIA Landmark 結構規範

### 語意 HTML 優先原則

| 替換前                  | 替換後                     | ARIA Role                |
| ----------------------- | -------------------------- | ------------------------ |
| `<div class="header">`  | `<header>`                 | `banner` （自動）        |
| `<div class="main">`    | `<main id="main-content">` | `main` （自動）          |
| `<div class="nav">`     | `<nav>`                    | `navigation` （自動）    |
| `<div class="footer">`  | `<footer>`                 | `contentinfo` （自動）   |
| `<div class="sidebar">` | `<aside>`                  | `complementary` （自動） |

### 多 Landmark 命名規則

```html
<!-- 多個 <nav> 時，各自加 aria-label -->
<nav aria-label="主要導覽">...</nav>
<nav aria-label="麵包屑導覽">...</nav>
<nav aria-label="頁尾導覽">...</nav>

<!-- 單一 <main> 不需 aria-label -->
<main id="main-content">...</main>
```

### 最終結構範例（HTML 專案）

```html
<body>
  <!-- Skip Link：body 開頭，Tab 鍵第一次觸發即 fixed 浮現 -->
  <a class="skip-link" href="#main-content">跳至主要內容</a>

  <header role="banner">
    <!-- 定位點 U：header 內部最前面 -->
    <a
      id="u"
      href="#u"
      name="u"
      accesskey="u"
      class="accesskey visually-hidden"
      title="上方選單區導盲磚"
      >:::1</a
    >
    <nav aria-label="主要導覽">...</nav>
  </header>

  <!-- tabindex="-1"：skip-link href="#main-content" 需此屬性才能聚焦非互動元素 -->
  <main id="main-content" tabindex="-1">
    <!-- 定位點 C：main 內部最前面 -->
    <a
      id="accesskey_c"
      href="#accesskey_c"
      accesskey="c"
      class="accesskey visually-hidden"
      title="中間主要內容區，此區塊呈現網頁的網頁內容"
      >:::2</a
    >
    <!-- 頁面主要內容 -->
  </main>

  <footer role="contentinfo">
    <!-- 定位點 Z：footer 內部最前面 -->
    <a
      id="z"
      href="#z"
      name="z"
      accesskey="z"
      class="accesskey visually-hidden"
      title="頁尾網站資訊導盲磚"
      >:::3</a
    >
    <!-- 頁尾內容 -->
  </footer>
</body>
```

### 最終結構範例（Vue 3 專案）

```vue
<!-- App.vue 或 DefaultLayout.vue -->
<template>
  <!-- Skip Link：body 開頭，Tab 鍵第一次觸發即 fixed 浮現 -->
  <a class="skip-link" href="#main-content">跳至主要內容</a>

  <header role="banner">
    <!-- 定位點 U：header 內部最前面 -->
    <a
      id="u"
      href="#u"
      name="u"
      accesskey="u"
      class="accesskey visually-hidden"
      title="上方選單區導盲磚"
      >:::1</a
    >
    <nav aria-label="主要導覽">...</nav>
  </header>

  <!-- tabindex="-1"：skip-link href="#main-content" 需此屬性才能聚焦非互動元素 -->
  <main id="main-content" tabindex="-1">
    <!-- 定位點 C：main 內部最前面 -->
    <a
      id="accesskey_c"
      href="#accesskey_c"
      accesskey="c"
      class="accesskey visually-hidden"
      title="中間主要內容區，此區塊呈現網頁的網頁內容"
      >:::2</a
    >
    <slot />
  </main>

  <footer role="contentinfo">
    <!-- 定位點 Z：footer 內部最前面 -->
    <a
      id="z"
      href="#z"
      name="z"
      accesskey="z"
      class="accesskey visually-hidden"
      title="頁尾網站資訊"
      >:::3</a
    >
    <!-- 頁尾內容 -->
  </footer>
</template>
```

---

## Sitemap 頁無障礙快速鍵說明段落

若目標專案有 Sitemap 頁面，在適當位置插入：

```html
<section aria-labelledby="accesskey-heading">
  <h2 id="accesskey-heading">無障礙網頁快速鍵設定</h2>
  <p>本網站提供以下鍵盤快速鍵（Accesskey），方便鍵盤使用者快速跳至各區域：</p>
  <ul>
    <li>
      <kbd>Alt</kbd>+<kbd>U</kbd>：上方選單連結區，此區塊列有本網站主要連結。
    </li>
    <li>
      <kbd>Alt</kbd>+<kbd>C</kbd>：中間主要內容區，此區塊呈現網頁的網頁內容。
    </li>
    <li><kbd>Alt</kbd>+<kbd>Z</kbd>：頁尾網站資訊區，此區塊有網站相關資訊。</li>
  </ul>
  <p>
    如果您的瀏覽器是 Firefox，快速鍵的使用方法是
    <kbd>Shift</kbd>+<kbd>Alt</kbd>+（快速鍵字母）， 例如
    <kbd>Shift</kbd>+<kbd>Alt</kbd>+<kbd>C</kbd> 會跳至網頁主要內容區。
  </p>
</section>
```

---

## 掃描邏輯：識別全域 Layout 檔案

執行時，依以下規則識別目標檔案：

### HTML 專案

- 含有 `<body>` 標籤的 `.html` 檔案
- 優先修改包含 `<header>` 和 `<footer>` 的主要模板

### Vue 3 專案

- `App.vue`（根元件）
- `DefaultLayout.vue` / `BaseLayout.vue` / `Layout.vue`（慣例命名）
- `src/layouts/` 目錄下所有 `.vue` 檔案

### Nunjucks / Jinja2 / Handlebars 模板

- `base.html` / `layout.html` / `_layout.html`（慣例命名）
- 含 `{% block content %}` 或 `{{% content %}}` 的模板檔案

---

## 注意事項

- **不修改業務邏輯**：只加入 landmark 結構與 accesskey，不動其他程式碼
- **冪等性**：若定位點已存在（偵測到 `.skip-link` / `id="u"` / `id="accesskey_c"` / `id="z"`），跳過不重複加入
- **CSS 不重複注入**：若已有 `.visually-hidden` 或 `.sr-only` 定義，沿用現有 class，不額外注入
- **備份建議**：修改前建議使用者執行 `git commit` 保留現狀

---

## 與其他 Skills 分工

| Skill                  | 職責                                 | 何時用                     |
| ---------------------- | ------------------------------------ | -------------------------- |
| **a11y-landmarks**     | 注入定位點與 landmark 結構           | 建站初期、導入無障礙規範時 |
| **a11y**               | 掃描、修復與 gate 簽核；TW-01／TW-02 修復批次交本 skill | 實作後驗收、交付前檢查 |
| **a11y-website-audit** | 對已部署 URL 執行掃描                | 生產環境定期審查           |
