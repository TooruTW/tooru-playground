# 無障礙審查報告 — {專案名稱}

| 項目 | 內容 |
| ---- | ---- |
| **審查日期** | YYYY-MM-DD |
| **版本** | v X.X.X |
| **審查工具** | `/a11y --mode G`（scan + review）, NVDA |
| **標準／等級** | 網站無障礙規範 115.05（依 WCAG 2.2）＋ TW-01～TW-06 ／ AA |

---

## 簽核結果

**Allow** | **Block** | **Defer**（三選一；判準見 [decision-matrix.md](./decision-matrix.md)）

**理由**：{簡述 1-2 句}
**附註**：{待確認項、Low backlog、Defer 的 Issue 與期限}

---

## 四層審查摘要

| 層 | 結果 | 說明 |
| --- | --- | --- |
| 層 1 修復驗證 | ✅／⚠️／❌ | 原始失敗 X、已修復 Y（Z%）、新增 N |
| 層 2 副作用 | ✅／⚠️／❌ | |
| 層 3 補充（只列有命中的類別） | ✅／⚠️／❌ | |
| 層 4 人工 | ✅／⚠️／❌ | |

---

## 必要檢核清單

| 檢測碼｜成功準則 | 項目 | 嚴重度 | 修復建議 | 狀態 |
|------|------|--------|---------|------|
| GN2140300E｜1.4.3 | 色彩對比不足 | 🔴 High | 文字改深至 #666666 | ⏳ |
| FA2240701E｜2.4.7 | 焦點指示器缺失 | 🔴 High | 恢復 outline / focus-visible | ⏳ |
| HM1130104C｜1.3.1 | 表單標籤缺失 | 🟡 Medium | 補 `<label>` 元素 | ⏳ |
| HM1410200C｜4.1.2 | ARIA 屬性不完整 | 🟡 Medium | 補 role, aria-label 等 | ⏳ |
| **修復總數** | — | — | — | **4 項** |
| **預估工時** | — | — | — | **8 小時** |

---

## 詳細項目

### 1. [GN2140300E｜1.4.3] 色彩對比不足 — 🔴 High

**位置**：.nav-link (#999999 on #FFFFFF)  
**現況**：4.47:1 (需 ≥4.5:1)  
**修復**：改至 #666666 (6.33:1 ✓)  

```css
.nav-link { color: #666666; }
```

---

### 2. [FA2240701E｜2.4.7] 焦點指示器缺失 — 🔴 High

**位置**：全站 button, input, [tabindex]  
**現況**：outline: none 移除焦點  
**修復**：恢復焦點指示器  

```css
button:focus-visible,
input:focus-visible {
  outline: 2px solid #0066cc;
  outline-offset: 2px;
}
```

---

### 3. [HM1130104C｜1.3.1] 表單標籤缺失 — 🟡 Medium

**位置**：/contact 表單的 email, phone input  
**現況**：無 `<label>` 元素  
**修復**：補 `<label>` 或 aria-label  

```html
<!-- 修復前 -->
<input type="email" placeholder="Email" />

<!-- 修復後 -->
<label for="email">Email</label>
<input id="email" type="email" />
```

---

### 4. [HM1410200C｜4.1.2] ARIA 屬性不完整 — 🟡 Medium

**位置**：模態視窗、動態列表  
**現況**：缺 role="dialog", aria-live 等  
**修復**：補完 ARIA 屬性清單  

詳見 [WCAG 2.2 ARIA 實踐指南](https://www.w3.org/WAI/ARIA/apg/)

---

## 簽核

**審查員簽核**：_________________  
**日期**：YYYY-MM-DD

---

> ⚠️ **免責聲明**：本報告由 AI 自動生成，僅供參考，最終修復驗審請由人工審查確認。
