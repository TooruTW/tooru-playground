# 焦點管理修復指南 (Focus Management Repair Strategy)

## 問題識別

焦點管理是鍵盤無障礙最重要的部分。常見問題包括：

- 焦點不可見或視覺不清
- 焦點順序混亂（Tab 順序不符邏輯）
- Modal 打開後焦點未轉移
- 動態內容出現時焦點未自動定位

---

## 焦點可見性修復

### 問題 1：完全看不到焦點

**症狀**

- Tab 時無任何視覺反饋
- 瀏覽器預設焦點被設計師隱藏（`outline: none`）

**根本原因**

```css
/* ❌ 常見的無障礙違規 */
*:focus {
  outline: none; /* 移除預設焦點 */
}
```

**修復方案**

```css
/* ✅ 恢復焦點 */
button:focus {
  outline: 2px solid #0066cc;
  outline-offset: 2px;
}

input:focus {
  outline: 2px solid #0066cc;
  outline-offset: 2px;
}

/* 適用所有互動元件 */
button:focus,
input:focus,
select:focus,
textarea:focus,
[tabindex]:focus {
  outline: 2px solid #0066cc;
  outline-offset: 2px;
}
```

**注意**

- `outline-offset: 2px` 避免焦點框遍蓋元件內容
- 邊框色應≥ 3:1 對比度（vs 周圍背景）
- 邊框寬度 2-3px 最佳（過厚看起來雜亂）

---

### 問題 2：焦點框對比度不足

**症狀**

- 焦點框存在但看不清

**根本原因**

```css
/* ❌ 焦點色太淺 */
button:focus {
  outline: 2px solid #cccccc; /* 淺灰，在白色背景上看不清 */
}

/* ❌ 與背景顏色接近 */
.btn-light:focus {
  outline: 2px solid #eeeeee; /* 背景已是 #E8E8E8，焦點看不清 */
}
```

**修復方案 A：深化焦點色**

```css
/* ✅ 使用高對比色 */
button:focus {
  outline: 2px solid #0066cc; /* 深藍，對比度高 */
}

/* 根據背景調整焦點色 */
.on-light:focus {
  outline: 2px solid #0066cc; /* 深藍 on 淺背景 */
}

.on-dark:focus {
  outline: 2px solid #66ccff; /* 亮藍 on 深背色 */
}
```

**修復方案 B：使用 Box-Shadow 替代 Outline**

```css
/* ✅ Box-shadow 焦點指示 */
button:focus {
  /* 外層白色間隙 + 內層深藍邊框 */
  box-shadow:
    0 0 0 2px white,
    0 0 0 4px #0066cc;
  outline: none;
}

/* 在深色背景上 */
.on-dark:focus {
  box-shadow:
    0 0 0 2px #333333,
    0 0 0 4px #66ccff;
}
```

---

### 問題 3：焦點框過度依賴邊界線

**症狀**

- 圓角按鈕焦點框與邊界不對齐（Outline 不跟隨 border-radius）

**修復方案**

```css
/* ✅ Box-shadow 完美跟隨邊界 */
button {
  border-radius: 8px;
}

button:focus {
  box-shadow:
    0 0 0 2px white,
    0 0 0 4px #0066cc;
  outline: none;
}

/* vs */

/* ❌ Outline 不跟隨圓角 */
button:focus {
  outline: 2px solid #0066cc;
}
```

---

## 焦點順序修復

### 問題 4：焦點順序混亂（DOM 順序 ≠ 視覺順序）

**症狀**

- Tab 時在頁面上看似隨意跳躍
- 從左上 → 右下 → 左中 → 右上 (非邏輯順序)

**根本原因**
通常是使用 CSS `position: absolute` 或 Flexbox 改變視覺順序，但 DOM 順序未變

**修復方案 A：調整 DOM 順序**

```html
<!-- ❌ DOM 順序：按鈕 → 標籤，但視覺顯示：標籤 → 按鈕 -->
<div style="display: flex; flex-direction: row-reverse;">
  <button>提交</button>
  <label>姓名</label>
</div>

<!-- ✅ 修正 DOM 順序 -->
<div style="display: flex;">
  <label>姓名</label>
  <button>提交</button>
</div>
```

**修復方案 B：使用 `tabindex`（不推薦）**

```html
<!-- 作為最後手段，應避免使用 -->
<div>
  <button tabindex="2">提交</button>
  <input type="text" tabindex="1" />
</div>

<!-- ✅ 推薦：改 DOM 順序，不用 tabindex -->
<div>
  <input type="text" />
  <button>提交</button>
</div>
```

**重點**

- 修復 DOM 順序是最佳方案
- 只有在 DOM 改變涉及複雜重構時，才使用 `tabindex`
- `tabindex=-1` 用於移除元件焦點能力（如裝飾按鈕）
- `tabindex=0` 讓非互動元件可焦點（謹慎使用）

---

### 問題 5：焦點陷阱（Modal 無法退出）

**症狀**

- Modal 打開後，Tab 無法回到背景頁面
- 焦點被 Modal 「困住」

**根本原因**

```css
/* ❌ 常見錯誤：背景設 pointer-events: none，但焦點仍可通過 Tab 抵達 */
.modal-overlay {
  pointer-events: none;
}

.page-container {
  /* 背景內容仍可被 Tab 抵達 */
}
```

**修復方案**

```javascript
// ✅ 焦點陷阱實作（JavaScript）
class Modal {
  open() {
    // 1. 記錄上一個焦點
    this.previouslyFocusedElement = document.activeElement;

    // 2. 移除背景焦點能力
    this.trapFocus();

    // 3. 將焦點移至 Modal
    this.focusFirst();
  }

  trapFocus() {
    // 取得 Modal 內所有可焦點元素
    const focusableElements = this.modal.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
    );

    const firstElement = focusableElements[0];
    const lastElement = focusableElements[focusableElements.length - 1];

    // 禁用背景焦點
    document.querySelectorAll("body > :not(.modal)").forEach((el) => {
      el.setAttribute("aria-hidden", "true");
      el.setAttribute("inert", ""); /* HTML inert attribute */
    });

    // Tab 循環處理
    this.modal.addEventListener("keydown", (e) => {
      if (e.key !== "Tab") return;

      if (e.shiftKey) {
        // Shift+Tab 在第一個元素時，跳至最後
        if (document.activeElement === firstElement) {
          lastElement.focus();
          e.preventDefault();
        }
      } else {
        // Tab 在最後一個元素時，跳至第一個
        if (document.activeElement === lastElement) {
          firstElement.focus();
          e.preventDefault();
        }
      }
    });
  }

  focusFirst() {
    const firstButton = this.modal.querySelector("button");
    if (firstButton) firstButton.focus();
  }

  close() {
    // 移除陷阱
    document.querySelectorAll('[aria-hidden="true"]').forEach((el) => {
      el.removeAttribute("aria-hidden");
      el.removeAttribute("inert");
    });

    // 恢復焦點
    if (this.previouslyFocusedElement) {
      this.previouslyFocusedElement.focus();
    }
  }
}
```

**HTML 結構**

```html
<!-- ✅ 推薦 -->
<div id="page-content" role="main">
  <!-- 頁面內容 -->
</div>

<div id="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
  <h2 id="modal-title">對話框標題</h2>
  <p>內容</p>
  <button>確認</button>
  <button>取消</button>
</div>
```

---

## 動態內容焦點管理

### 問題 6：新內容出現時焦點不動

**症狀**

- 按下「搜尋」後，結果列表出現但焦點仍停留在搜尋按鈕
- 使用者不知道新內容已加載

**修復方案**

```javascript
// ✅ 主動將焦點移至新結果
async function search() {
  try {
    const results = await fetchResults();

    // 1. 更新 DOM
    resultContainer.innerHTML = renderResults(results);

    // 2. 將焦點移至結果列表
    const firstResult = resultContainer.querySelector("a");
    if (firstResult) {
      firstResult.focus();
      firstResult.scrollIntoView({ behavior: "smooth" });
    }

    // 3. 公告新內容（給螢幕閱讀器）
    liveRegion.textContent = `找到 ${results.length} 個結果`;
  } catch (error) {
    handleError(error);
  }
}
```

**ARIA Live Region 搭配**

```html
<!-- ✅ 螢幕閱讀器會公告此區域變化 -->
<div aria-live="polite" aria-atomic="true" class="live-region">
  <!-- 搜尋結果會自動朗讀 -->
</div>

<div id="search-results">
  <!-- 結果列表 -->
</div>
```

---

### 問題 7：Dropdown 打開時焦點不動

**症狀**

- 點擊下拉選單後，焦點仍在按鈕，使用者看不到選項

**修復方案**

```javascript
class Dropdown {
  open() {
    this.menu.style.display = "block";

    // ✅ 焦點移至第一個選項
    const firstOption = this.menu.querySelector('[role="option"]');
    if (firstOption) {
      firstOption.focus();
    }
  }

  // 鍵盤導航
  setupKeyboard() {
    this.menu.addEventListener("keydown", (e) => {
      const items = Array.from(this.menu.querySelectorAll('[role="option"]'));
      const currentIndex = items.indexOf(document.activeElement);

      if (e.key === "ArrowDown") {
        const nextIndex = (currentIndex + 1) % items.length;
        items[nextIndex].focus();
        e.preventDefault();
      }

      if (e.key === "ArrowUp") {
        const prevIndex =
          currentIndex === 0 ? items.length - 1 : currentIndex - 1;
        items[prevIndex].focus();
        e.preventDefault();
      }
    });
  }
}
```

**HTML**

```html
<button aria-haspopup="listbox" aria-expanded="false" id="dropdown-btn">
  選擇
</button>

<div role="listbox" aria-labelledby="dropdown-btn" hidden>
  <div role="option">選項 1</div>
  <div role="option">選項 2</div>
  <div role="option">選項 3</div>
</div>
```

---

## 檢查清單

修復焦點管理後，驗證以下項目：

- [ ] **焦點可見** — Tab 時有清晰視覺反饋
- [ ] **焦點對比** — 焦點邊框對比度 ≥ 3:1
- [ ] **焦點順序** — Tab 順序符合邏輯（由上到下、由左到右）
- [ ] **無焦點陷阱** — 可以 Tab 遍歷整個頁面
- [ ] **Modal 焦點** — Modal 打開時焦點移至 Modal，關閉時回到觸發器
- [ ] **動態內容** — 新內容出現時焦點自動定位
- [ ] **Dropdown 焦點** — 打開下拉選單時焦點移至第一個選項
- [ ] **螢幕閱讀器** — 使用 NVDA/VoiceOver 驗證焦點位置朗讀

---

## 相關資源

- [WebAIM — Keyboard Accessibility](https://webaim.org/articles/keyboard/)
- [MDN — Focus Management](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise)
- [ARIA Authoring Practices — Dialog (Modal)](https://www.w3.org/WAI/ARIA/apg/patterns/dialogmodal/)
- [WCAG 2.2 — Focus Visible](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html)
