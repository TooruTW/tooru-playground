# ARIA 模式修復指南 (ARIA Patterns Repair Strategy)

## 概述

ARIA (Accessible Rich Internet Applications) 用於增強複雜互動元件的語義。常見誤用包括錯誤的 role、狀態屬性未更新、層級結構混亂等。

---

## 基本 ARIA 修復

### 問題 1：使用 `<div>` 模擬按鈕但無 ARIA

**症狀**

- 螢幕閱讀器讀到「div」，不知道可以點擊

**修復方案 A：改用語義 HTML**

```html
<!-- ❌ 錯誤 -->
<div onclick="handleSubmit()">提交</div>

<!-- ✅ 推薦 -->
<button type="button" id="btnSubmit">提交</button>
<script nonce="…">
  document.getElementById("btnSubmit").addEventListener("click", handleSubmit);
</script>

<!-- ✅ 若必須用 div -->
<div role="button" tabindex="0" id="divSubmit" aria-label="提交表單">提交</div>
<script nonce="…">
  const el = document.getElementById("divSubmit");
  el.addEventListener("click", handleSubmit);
  el.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      handleSubmit();
    }
  });
</script>
```

**重點**

- 優先使用語義 HTML
- 事件一律用 `addEventListener` 綁定，不寫 `onclick` 等行內屬性；網站套用 CSP（`script-src` 只允許 nonce）時，行內事件會被瀏覽器擋下。規則見 [patterns.md §18](../../scan/references/patterns.md#18-連結與按鈕語意相容-csp)
- 若用 `role="button"`，需手動添加：
  - `tabindex="0"` (鍵盤可焦點)
  - 鍵盤事件處理 (Enter/Space)
  - `aria-label` (若內容不明確)

### 問題 2：使用 `<span>` 模擬連結

**症狀**

- 螢幕閱讀器不認為這是連結
- 鍵盤無法激活

**修復方案**

```html
<!-- ❌ 錯誤 -->
<span onclick="navigate('/contact')">聯絡我們</span>

<!-- ✅ 正確 -->
<a href="/contact">聯絡我們</a>

<!-- ✅ SPA 路由：保留真實 href，由路由攔截一般點擊、放行修飾鍵 -->
<a href="/contact" class="js-route">聯絡我們</a>

<!-- ❌ 不要用 href="#" 或 javascript: 搭配行內 onclick -->
<a href="#" onclick="navigate('/contact'); return false;">聯絡我們</a>
```

**重點**

- 會換頁就給真實網址，中鍵與 Ctrl／Shift／⌘＋點擊才能另開分頁
- 攔截點擊的寫法見 [patterns.md §18](../../scan/references/patterns.md#18-連結與按鈕語意相容-csp)

---

## Tab 與選項卡模式 (Tabs & Tabpanel)

### 問題 3：Tab 切換無 ARIA 角色

**症狀**

- 螢幕閱讀器不知道這是選項卡
- 無法快速導航

**修復方案**

```html
<!-- ✅ 正確的 Tab 結構 -->
<div role="tablist">
  <button role="tab" aria-selected="true" aria-controls="panel-1" id="tab-1">
    標籤 1
  </button>
  <button
    role="tab"
    aria-selected="false"
    aria-controls="panel-2"
    id="tab-2"
    tabindex="-1"
  >
    標籤 2
  </button>
  <button
    role="tab"
    aria-selected="false"
    aria-controls="panel-3"
    id="tab-3"
    tabindex="-1"
  >
    標籤 3
  </button>
</div>

<div id="panel-1" role="tabpanel" aria-labelledby="tab-1">內容 1</div>
<div id="panel-2" role="tabpanel" aria-labelledby="tab-2" hidden>內容 2</div>
<div id="panel-3" role="tabpanel" aria-labelledby="tab-3" hidden>內容 3</div>
```

**重點**

- `role="tablist"` 包含所有 tab 按鈕
- `role="tab"` 用於選項卡按鈕
- `aria-selected="true"` 表示當前選項卡
- `aria-controls` 指向對應的 panel ID
- 未選中的 tab 應 `tabindex="-1"`
- 對應 panel: `role="tabpanel"` + `aria-labelledby`
- `role="tab"` 必須是 `role="tablist"` 的直接子元素。常見的 `<ul role="tablist"><li><a role="tab">` 寫法中間隔了 `li`，axe 會報 `aria-required-children`、`aria-required-parent`、`listitem`；修法是 `li` 加 `role="presentation"`，或改成上方的 `<div>`＋`<button>` 結構

```html
<!-- ❌ 中間隔 li -->
<ul role="tablist">
  <li><a role="tab" aria-selected="true">標籤 1</a></li>
</ul>

<!-- ✅ li 去除語意 -->
<ul role="tablist">
  <li role="presentation">
    <button type="button" role="tab" aria-selected="true">標籤 1</button>
  </li>
</ul>
```

### 問題 4：Tab 鍵盤導航不完整

**症狀**

- Arrow 鍵無法切換選項卡
- 必須用滑鼠

**修復方案（JavaScript）**

```javascript
const tabs = document.querySelectorAll('[role="tab"]');

tabs.forEach((tab) => {
  tab.addEventListener("keydown", (e) => {
    let targetTab;

    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      targetTab = tab.nextElementSibling || tabs[0];
      e.preventDefault();
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      targetTab = tab.previousElementSibling || tabs[tabs.length - 1];
      e.preventDefault();
    } else if (e.key === "Home") {
      targetTab = tabs[0];
      e.preventDefault();
    } else if (e.key === "End") {
      targetTab = tabs[tabs.length - 1];
      e.preventDefault();
    }

    if (targetTab) {
      selectTab(targetTab);
    }
  });
});

function selectTab(tab) {
  // 清除所有 selected
  tabs.forEach((t) => {
    t.setAttribute("aria-selected", "false");
    t.setAttribute("tabindex", "-1");
  });

  // 設置新選項卡
  tab.setAttribute("aria-selected", "true");
  tab.setAttribute("tabindex", "0");
  tab.focus();

  // 顯示對應 panel
  const panelId = tab.getAttribute("aria-controls");
  document.querySelectorAll('[role="tabpanel"]').forEach((panel) => {
    panel.hidden = panel.id !== panelId;
  });
}
```

---

## 選單與導航 (Menu & Navigation)

### 問題 5：下拉選單無 ARIA 角色

**症狀**

- 螢幕閱讀器不知道這是選單
- 無法預測選項數量

**修復方案**

```html
<!-- ✅ 正確的下拉選單 -->
<button
  aria-haspopup="true"
  aria-expanded="false"
  aria-controls="menu-1"
  id="menu-button"
>
  選單 ▼
</button>

<div id="menu-1" role="menu" aria-labelledby="menu-button" hidden>
  <a href="#" role="menuitem">選項 1</a>
  <a href="#" role="menuitem">選項 2</a>
  <a href="#" role="menuitem">選項 3</a>
</div>
```

**重點**

- `aria-haspopup="true"` 表示有下拉選單
- `aria-expanded` 表示選單打開/關閉狀態
- `role="menuitem"` 用於選單項

### 問題 6：麵包屑導航無分隔符標記

**症狀**

- 螢幕閱讀器讀「首頁 > 產品 > 詳情」時，「>」也被朗讀

**修復方案**

```html
<!-- ❌ 錯誤 -->
<nav>
  <a href="/">首頁</a> > <a href="/products">產品</a> > <span>詳情</span>
</nav>

<!-- ✅ 正確 -->
<nav aria-label="breadcrumb">
  <ol>
    <li><a href="/">首頁</a></li>
    <li><a href="/products">產品</a></li>
    <li>
      <span aria-current="page">詳情</span>
    </li>
  </ol>
</nav>

<style>
  /* CSS 生成分隔符，不在 HTML 中 */
  nav ol li:not(:last-child)::after {
    content: " > ";
    margin: 0 0.5em;
  }
</style>
```

---

## 對話框與提示 (Dialog & Tooltips)

### 問題 7：Modal 無 ARIA 屬性

**症狀**

- 螢幕閱讀器不知道這是對話框
- 無法知道背景內容被"隱藏"

**修復方案**

```html
<!-- ✅ 正確的 Modal 結構 -->
<div
  role="dialog"
  aria-modal="true"
  aria-labelledby="dialog-title"
  aria-describedby="dialog-desc"
  id="my-dialog"
>
  <h2 id="dialog-title">確認操作</h2>
  <p id="dialog-desc">你確定要刪除此項目嗎？</p>
  <button>確認</button>
  <button>取消</button>
</div>

<!-- JavaScript：背景 inert 處理 -->
<script>
  function openModal() {
    const modal = document.getElementById("my-dialog");
    const main = document.querySelector("main");

    modal.style.display = "block";
    main.setAttribute("aria-hidden", "true");
    main.setAttribute("inert", "");

    // 焦點移至 modal
    modal.querySelector("button").focus();
  }
</script>
```

### 問題 8：Tooltip 無正確標記

**症狀**

- 螢幕閱讀器完全忽略 tooltip
- 視障使用者無法獲得 tooltip 資訊

**修復方案**

```html
<!-- ❌ 錯誤：div 不是 tooltip -->
<div class="tooltip">需要幫助?</div>

<!-- ✅ 正確：使用 aria-describedby -->
<button id="help-btn" aria-describedby="help-tooltip">?</button>
<div id="help-tooltip" role="tooltip" aria-hidden="false">
  點擊此按鈕查看幫助資訊
</div>

<!-- ✅ 替代：title 屬性 -->
<button title="查看幫助資訊">?</button>
```

---

## Live Region 與動態更新

### 問題 9：動態內容更新不通知螢幕閱讀器

**症狀**

- 搜尋結果更新但螢幕閱讀器未公告
- 錯誤訊息出現但未朗讀

**修復方案**

```html
<!-- ✅ Live region：polite (不打斷) vs assertive (打斷) -->
<div aria-live="polite" aria-atomic="true" id="search-results-live">
  <!-- 內容動態更新 -->
</div>

<div aria-live="assertive" id="error-messages">
  <!-- 重要錯誤訊息 -->
</div>
```

**JavaScript**

```javascript
function updateSearchResults(results) {
  const liveRegion = document.getElementById("search-results-live");
  liveRegion.textContent = `找到 ${results.length} 個結果`;
  // 螢幕閱讀器會公告此更新

  const resultsList = document.getElementById("results");
  resultsList.innerHTML = results.map((r) => `<li>${r.title}</li>`).join("");
}

function showError(message) {
  const errorRegion = document.getElementById("error-messages");
  errorRegion.textContent = message;
  errorRegion.setAttribute("aria-live", "assertive");
  // 螢幕閱讀器會立即公告
}
```

---

## ARIA 反模式警告

### ❌ 常見誤用 (勿模仿)

| 反模式                             | 原因                  | 修復                             |
| ---------------------------------- | --------------------- | -------------------------------- |
| `role="link"` on `<a>`             | 冗餘，`<a>` 已是 link | 移除 role                        |
| `aria-hidden="true"` on 可焦點元素 | 焦點可達但隱藏        | 改用 `inert` 或 `tabindex="-1"`  |
| `aria-label` on 文字內容           | 蓋蓋文本標籤          | 改用語義標籤或 `aria-labelledby` |
| 濫用 `role="presentation"`         | 移除所有語義          | 只在必要時使用（如裝飾 table）   |
| 忘記更新 `aria-*` 狀態             | 狀態不同步            | 使用 JavaScript 同步更新         |

---

## 檢查清單

修復 ARIA 後，驗證以下項目：

- [ ] **優先使用語義 HTML** — 勿過度用 ARIA
- [ ] **角色正確** — `role` 符合元件類型
- [ ] **狀態同步** — `aria-selected` / `aria-expanded` 會動態更新
- [ ] **標籤清晰** — `aria-label` / `aria-labelledby` 準備
- [ ] **連接正確** — `aria-controls` / `aria-describedby` 指向有效 ID
- [ ] **Live Region 工作** — 動態更新時螢幕閱讀器公告
- [ ] **鍵盤導航完整** — Arrow、Tab、Enter 鍵都有效
- [ ] **焦點陷阱已修復** — Modal 等特殊情況焦點受控

---

## 相關資源

- [ARIA Authoring Practices Guide](https://www.w3.org/WAI/ARIA/apg/)
- [MDN — ARIA](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA)
- [WebAIM — ARIA](https://webaim.org/articles/aria/)
