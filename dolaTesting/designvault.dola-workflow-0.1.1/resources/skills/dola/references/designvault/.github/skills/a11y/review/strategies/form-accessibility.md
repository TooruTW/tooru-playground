# 表單無障礙修復指南 (Form Accessibility Repair Strategy)

**Last Updated:** 2026-11-06

## 問題識別

表單是最常出現無障礙問題的區域。無障礙掃描常發現：

- 欄位無標籤或標籤未正確關聯
- 錯誤訊息無法與對應欄位關聯
- 必填項目僅用視覺標記（如紅色 \*）
- 表單驗證時焦點未自動定位至錯誤欄位

---

## 標籤與欄位關聯

### 問題 1：欄位沒有標籤

**症狀**

- 螢幕閱讀器讀到「輸入框」，不知道是什麼欄位
- 使用者無法理解需要輸入什麼

**修復方案 A：使用 `<label>` 元素**

```html
<!-- ❌ 錯誤 -->
<input type="text" placeholder="姓名" />

<!-- ✅ 正確 -->
<label for="name">姓名</label>
<input id="name" type="text" />

<!-- ✅ 替代方案：隱式關聯 -->
<label>
  姓名
  <input type="text" />
</label>
```

**重點**

- `for` 屬性必須匹配 `id`（區分大小寫）
- Placeholder 不能替代 `<label>`
- 隱式標籤 (將 input 放在 label 內) 也有效，但明確 `for` 更清晰

### 問題 2：多個欄位共享標籤

**症狀**

- 一個標籤對應多個輸入框，螢幕閱讀器無法準確識別

**修復方案**

```html
<!-- ❌ 錯誤 -->
<label for="date">日期</label>
<input id="date" type="text" placeholder="年" />
<input type="text" placeholder="月" />
<input type="text" placeholder="日" />

<!-- ✅ 正確 -->
<fieldset>
  <legend>日期</legend>
  <label for="date-year">年</label>
  <input id="date-year" type="text" placeholder="YYYY" />

  <label for="date-month">月</label>
  <input id="date-month" type="text" placeholder="MM" />

  <label for="date-day">日</label>
  <input id="date-day" type="text" placeholder="DD" />
</fieldset>
```

---

## 必填項目標記

### 問題 3：必填項目僅用 `*` 或顏色標記

**症狀**

- 色盲使用者看不到紅色的標記
- 螢幕閱讀器不知道字段是必填的
- `*` 沒有文字說明

**修復方案 A：使用 `aria-required`**

```html
<!-- ✅ 正確 -->
<label for="email"> email 地址 <span aria-label="required">*</span> </label>
<input id="email" type="email" aria-required="true" />

<!-- ✅ 更清晰版本 -->
<label for="email">
  email 地址 <span class="required-indicator" aria-label="必填">*</span>
</label>
<input id="email" type="email" aria-required="true" />

<style>
  .required-indicator {
    color: #cc0000;
    font-weight: bold;
    margin-left: 0.25rem;
  }
</style>
```

**修復方案 B：使用 `<abbr>` 標籤**

```html
<!-- ✅ abbr 提供標題 (hover 時顯示) -->
<label for="name"> 姓名 <abbr title="必填">*</abbr> </label>
<input id="name" type="text" aria-required="true" />
```

---

## 錯誤訊息與驗證

### 問題 4：錯誤訊息無法與欄位關聯

**症狀**

- 螢幕閱讀器讀不出哪個欄位出錯
- 視障使用者無法找到錯誤資訊

**修復方案 A：使用 `aria-describedby`**

```html
<!-- ❌ 錯誤 -->
<input type="email" />
<span style="color: red;">請輸入有效 email</span>

<!-- ✅ 正確 -->
<input
  id="email"
  type="email"
  aria-required="true"
  aria-describedby="email-error"
/>
<span id="email-error" style="color: #cc0000;"> ❌ 請輸入有效 email 格式 </span>

<!-- ✅ 搭配 aria-invalid 表示狀態 -->
<input
  id="email"
  type="email"
  aria-invalid="true"
  aria-describedby="email-error"
/>
```

**重點**

- `aria-describedby` 指向錯誤訊息的 ID
- `aria-invalid="true"` 表示驗證失敗
- 螢幕閱讀器會連讀：「Email，必填，請輸入有效 email 格式」

### 問題 5：表單提交後焦點未移動

**症狀**

- 驗證失敗後，焦點仍在提交按鈕
- 使用者不知道去哪看錯誤訊息

**修復方案**

```javascript
// ✅ 驗證失敗後，焦點移至第一個錯誤欄位
form.addEventListener("submit", async (e) => {
  e.preventDefault();

  try {
    const errors = validateForm();

    if (errors.length > 0) {
      // 1. 找出第一個錯誤欄位
      const firstErrorField = document.getElementById(errors[0].fieldId);

      // 2. 移動焦點
      firstErrorField.focus();
      firstErrorField.scrollIntoView({ behavior: "smooth" });

      // 3. 公告錯誤數量 (給螢幕閱讀器)
      announceError(`表單有 ${errors.length} 個錯誤`);
    } else {
      // 提交表單
      form.submit();
    }
  } catch (error) {
    console.error(error);
  }
});

// ✅ 公告錯誤的 live region
function announceError(message) {
  const liveRegion = document.getElementById("form-errors-live");
  liveRegion.textContent = message;
  liveRegion.setAttribute("aria-live", "assertive");
}
```

**HTML**

```html
<!-- ✅ Live region 用於公告錯誤 -->
<div id="form-errors-live" aria-live="assertive" aria-atomic="true"></div>

<form id="contact-form">
  <!-- 欄位 -->
  <button type="submit">提交</button>
</form>
```

---

## 複選框與單選按鈕

### 問題 6：複選框/單選按鈕標籤不清

**症狀**

- 螢幕閱讀器不知道複選框用途
- 點擊標籤時複選框不響應

**修復方案**

```html
<!-- ❌ 錯誤：標籤未關聯 -->
<input type="checkbox" id="agree" />
同意條款

<!-- ✅ 正確 -->
<input type="checkbox" id="agree" />
<label for="agree">我同意服務條款</label>

<!-- ✅ 替代（隱式標籤） -->
<label>
  <input type="checkbox" />
  我同意服務條款
</label>
```

### 問題 7：單選按鈕群組無分組

**症狀**

- 螢幕閱讀器讀不出群組名稱
- 使用者無法理解選項代表什麼

**修復方案**

```html
<!-- ❌ 錯誤：無分組 -->
<input type="radio" name="size" id="small" />
<label for="small">小</label>

<input type="radio" name="size" id="medium" />
<label for="medium">中</label>

<input type="radio" name="size" id="large" />
<label for="large">大</label>

<!-- ✅ 正確：使用 fieldset -->
<fieldset>
  <legend>尺寸選擇</legend>

  <input type="radio" name="size" id="small" />
  <label for="small">小</label>

  <input type="radio" name="size" id="medium" />
  <label for="medium">中</label>

  <input type="radio" name="size" id="large" />
  <label for="large">大</label>
</fieldset>
```

---

## 下拉選單與文字區域

### 問題 8：下拉選單無標籤

**症狀**

- 螢幕閱讀器不知道下拉選單用途

**修復方案**

```html
<!-- ❌ 錯誤 -->
<select>
  <option>台北</option>
  <option>台中</option>
  <option>台南</option>
</select>

<!-- ✅ 正確 -->
<label for="city">城市</label>
<select id="city" name="city">
  <option value="">-- 請選擇 --</option>
  <option value="taipei">台北</option>
  <option value="taichung">台中</option>
  <option value="tainan">台南</option>
</select>
```

### 問題 9：文字區域無標籤或無行高

**症狀**

- 螢幕閱讀器不知道文字區域的用途
- 排版過緊，難以閱讀

**修復方案**

```html
<!-- ❌ 錯誤 -->
<textarea placeholder="留言" style="line-height: 1;"></textarea>

<!-- ✅ 正確 -->
<label for="message">留言</label>
<textarea
  id="message"
  name="message"
  style="line-height: 1.6; min-height: 150px;"
  aria-required="true"
></textarea>
```

---

## 表單結構與分組

### 問題 10：大表單無分組

**症狀**

- 螢幕閱讀器難以掌握表單結構
- 多行表單難以理解

**修復方案**

```html
<!-- ✅ 使用 fieldset 分組 -->
<form>
  <fieldset>
    <legend>個人資訊</legend>
    <label for="first-name">名字</label>
    <input id="first-name" type="text" />

    <label for="last-name">姓氏</label>
    <input id="last-name" type="text" />
  </fieldset>

  <fieldset>
    <legend>聯絡方式</legend>
    <label for="email">Email</label>
    <input id="email" type="email" />

    <label for="phone">電話</label>
    <input id="phone" type="tel" />
  </fieldset>

  <button type="submit">提交</button>
</form>
```

---

## 輸入目的、重複輸入與認證

### 問題 11：個人資料欄位未標示輸入目的（WCAG 1.3.5，AA）

收集使用者本人資料的欄位要用 `autocomplete` 標示用途，讓瀏覽器與輔助科技能自動填入或顯示圖示。

```html
<!-- ❌ 修復前 -->
<input type="text" name="n" />
<input type="tel" name="p" />

<!-- ✅ 修復後 -->
<label for="name">姓名</label>
<input id="name" type="text" autocomplete="name" />
<label for="tel">手機</label>
<input id="tel" type="tel" autocomplete="tel" />
<label for="email">Email</label>
<input id="email" type="email" autocomplete="email" />
```

### 問題 12：同一流程要求重複輸入（WCAG 3.3.7，A）

同一流程中先前已輸入的資料，再次需要時須自動帶入或提供選擇，不可要求使用者重打。例外：重新輸入是安全必要（如設定新密碼的確認欄）、先前資料已失效。

```html
<!-- ✅ 寄送地址沿用帳單地址 -->
<label>
  <input type="checkbox" id="same-as-billing" checked />
  寄送地址同帳單地址
</label>
```

### 問題 13：登入要求認知功能測試（WCAG 3.3.8，AA）

認證流程不得要求記憶、轉錄或解謎，除非提供替代方式或輔助機制。

- 密碼欄位不可阻擋貼上與密碼管理器自動填入：`autocomplete="current-password"`／`"new-password"`
- OTP 欄位加 `autocomplete="one-time-code"`，允許貼上
- 圖片驗證碼改用不需認知測試的替代方式（OTP、passkey、Email 連結）

```html
<label for="pwd">密碼</label>
<input id="pwd" type="password" autocomplete="current-password" />

<label for="otp">簡訊驗證碼</label>
<input id="otp" inputmode="numeric" autocomplete="one-time-code" />
```

---

## 檢查清單

修復表單無障礙後，驗證以下項目：

- [ ] **每個欄位有標籤** — 且標籤正確關聯到欄位
- [ ] **必填標記** — 同時使用視覺 + `aria-required`
- [ ] **錯誤訊息清晰** — 使用 `aria-describedby` 關聯
- [ ] **驗證焦點轉移** — 提交失敗後焦點移至第一個錯誤欄位
- [ ] **複選框標籤可點** — 標籤關聯正確
- [ ] **單選群組分組** — 使用 `<fieldset>` 和 `<legend>`
- [ ] **下拉選單標籤** — 每個 `<select>` 有 `<label>`
- [ ] **文字區域排版** — 行高 ≥ 1.5，最小高度 ≥ 150px
- [ ] **螢幕閱讀器測試** — NVDA 或 VoiceOver 能完整朗讀表單
- [ ] **鍵盤只操作** — 僅用鍵盤可填寫並提交表單
- [ ] **輸入目的** — 個人資料欄位有正確的 `autocomplete`（1.3.5）
- [ ] **不重複輸入** — 同一流程先前輸入的資料自動帶入或可選擇（3.3.7）
- [ ] **無障礙認證** — 登入不要求認知測試，密碼與 OTP 可貼上與自動填入（3.3.8）

---

## 相關資源

- [WCAG 2.2 — Labels or Instructions](https://www.w3.org/WAI/WCAG22/Understanding/labels-or-instructions.html)
- [WebAIM — Creating Accessible Forms](https://webaim.org/articles/form_labels/)
- [MDN — HTML Form Accessibility](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Roles/form_role)
- [ARIA Authoring Practices — Form Patterns](https://www.w3.org/WAI/ARIA/apg/patterns/form/)
