# 色彩對比度修復指南 (Color Contrast Repair Strategy)

## 問題識別

無障礙掃描發現色彩對比度不足時，需要判斷問題類型並選擇適當修復方案。

---

## 常見對比度問題分類

### 1. 文字對比不足

**症狀識別**

- 淺灰文字 (#AAA+) + 白色背景 → 對比 < 4.5:1
- 深灰 (#666) + 淺背景 → 對比 3:1-4.5:1（WCAG AA 邊界）
- 彩色文字 (如紅色文字) + 非白色背景 → 變數大

**快速檢查工具**

- WebAIM Contrast Checker
- Stark (Figma 插件)
- Accessibility Insights
- Chrome DevTools (Accessibility Audit)

---

## 修復策略

### 策略 A：調暗文字色

**最直接的方案**

```
修復前：#999999（淺灰） on #FFFFFF（白）→ 對比 4.47:1 ✓
修復前：#AAAAAA（更淺灰）on #FFFFFF（白）→ 對比 3.99:1 ✗
修復後：#666666（深灰）on #FFFFFF（白）→ 對比 6.33:1 ✓
```

**優點**

- 實施簡單，只需改 1 個色值
- 不影響其他元件
- 對設計系統改動最小

**缺點**

- 可能讓低優先級資訊過於醒目
- 破壞視覺層級（若設計刻意用淺色）

**適用場景**

- 主要內容文字（標題、段落、列表項）
- 正常狀態標籤
- 任何需要高可讀性的文字

**程式碼範例**

```css
/* 修復前 */
.text-secondary {
  color: #999999;
}

/* 修復後 */
.text-secondary {
  color: #666666; /* 改深 */
  /* 或使用設計 token */
  color: var(--color-text-secondary-a11y);
}

/* 顏色 token 定義 */
:root {
  --color-text-secondary: #999999; /* 原始（可能不符 WCAG） */
  --color-text-secondary-a11y: #666666; /* 無障礙版本 */
}
```

---

### 策略 B：改淺背景色

**背景更淺以增加對比**

```
修復前：#333333（深灰文字）on #F5F5F5（淺灰背景）→ 對比 10.5:1 ✓
修復前：#333333（深灰文字）on #EEEEEE（更淺）→ 對比不變（文字深度相同）
修復後：#333333（深灰文字）on #FFFFFF（白背景）→ 對比可能升高
```

**優點**

- 保留文字原有深度（重要若設計刻意選用該色）
- 背景色改變往往不拉低視覺層級

**缺點**

- 若背景已是白色，無法進一步改淺
- 影響卡片、區段背景等視覺分隔

**適用場景**

- 強調區域（卡片、提示框）背景過深
- 輸入框、文本區較暗背景
- 需保留原始文字色而無法改深文字的情況

**程式碼範例**

```css
/* 修復前 */
.info-box {
  background-color: #f0f0f0;
  color: #333333;
  /* 對比不足 */
}

/* 修復後 */
.info-box {
  background-color: #fafafa; /* 從 F0 改淺到 FA */
  color: #333333;
  /* 或改為白 */
  background-color: #ffffff;
}
```

---

### 策略 C：雙向調整（文字 + 背景）

**平衡改變，保留設計視覺**

```
修復前：#888888 on #F8F8F8 → 對比不足
修復後：#555555（文字深） + #FFFFFF（背景白） → 對比來到要求
```

**優點**

- 可微調設計感，同時滿足對比度要求
- 背景和文字都輕微改變，視覺影響最小

**缺點**

- 需要更精確的色值計算
- 涉及 2 個 token 修改

**適用場景**

- 背景與文字都有設計考量，都不想大幅改變
- 整個色卡需要統一升級對比度

**計算工具**

```javascript
// 快速計算所需對比度
function calculateContrast(color1, color2) {
  // 計算相對亮度
  const lum1 = calculateLuminance(color1);
  const lum2 = calculateLuminance(color2);

  // 對比度 = (Lmax + 0.05) / (Lmin + 0.05)
  return (Math.max(lum1, lum2) + 0.05) / (Math.min(lum1, lum2) + 0.05);
}

// 資源：https://www.w3.org/WAI/WCAG21/Techniques/general/G17.html
```

---

### 策略 D：添加邊框或陰影

**不改色值，改用邊框增加視覺對比**

```
修復前：#888888 文字 on #F8F8F8 → 對比不足，但設計堅持這色卡
修復後：保留原色 + 添加 1px #555555 邊框 → 增加視覺分隔
```

**優點**

- 保留原始色彩設計
- 增加設計細節感
- 特別適用於按鈕、卡片等有邊界元件

**缺點**

- 無法直接解決純文字對比問題（如段落文字）
- 涉及多層視覺元素，可能增加視覺複雜度

**適用場景**

- 按鈕、輸入框邊框不夠明顯
- 卡片、面板需要更強邊界分隔
- 狀態指示符

**程式碼範例**

```css
/* 修復前 */
button {
  background-color: #e8e8e8;
  color: #888888;
  border: 1px solid #e8e8e8;
}

/* 修復後 - 添加邊框對比 */
button {
  background-color: #e8e8e8;
  color: #888888;
  border: 2px solid #555555; /* 深邊框 */
}

/* 修復後 - 替代方案：陰影 */
button {
  background-color: #e8e8e8;
  color: #888888;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2); /* 陰影增加視覺深度 */
}
```

---

### 策略 E：針對特定狀態修復

**禁用、懸停、活躍狀態的對比調整**

#### 禁用狀態 (Disabled)

```css
/* ✅ 推薦 */
button:disabled {
  color: #999999; /* 淺色表示禁用 */
  opacity: 0.5; /* 搭配 opacity，無需對比度達 4.5:1 */
}

/* 或 */
button:disabled {
  color: #666666; /* 對比足夠的深色 */
  background-color: #f5f5f5; /* 淡背景 */
}
```

#### 懸停狀態 (Hover)

```css
/* ✅ 推薦 */
button:hover {
  background-color: #0052cc; /* 深化背景色 */
  color: #ffffff; /* 放亮文字 */
  /* 結果：對比度升高 */
}

/* ❌ 避免 */
button:hover {
  color: #aaaaaa; /* 反而更淺 */
}
```

#### 活躍/選中狀態 (Active/Selected)

```css
/* ✅ 推薦 */
.tab-item.active {
  border-bottom: 3px solid #0066cc; /* 強烈視覺反饋 */
  color: #000000; /* 深色文字 */
}

/* ❌ 避免 */
.tab-item.active {
  color: #0066cc; /* 僅用顏色，對比不足 */
}
```

---

## 對比度級別參考

| 標準               | 正文  | 大文字 (18px+) | 用途     |
| ------------------ | ----- | -------------- | -------- |
| WCAG AA (最少要求) | 4.5:1 | 3:1            | 法律標準 |
| WCAG AAA (增強)    | 7:1   | 4.5:1          | 推薦     |
| 舒適閱讀           | 8:1+  | 6:1+           | 最佳實踐 |

---

## 色盲友善設計

修復文字對比時，應同時檢查色盲使用者的體驗。

**檢查工具**

- Coblis (https://www.color-blindness.com/coblis-color-blindness-simulator/)
- Stark 插件的「色盲檢查」

**常見陷阱**

| 場景             | 問題                 | 修復                                 |
| ---------------- | -------------------- | ------------------------------------ |
| 紅文字 on 綠背景 | 紅綠色盲無法區分     | 改用紅文 + 藍背景或添加圖示          |
| 黃文字 on 白背景 | 所有色盲模式都無法看 | 改用深色或邊框                       |
| 灰色調           | 通常對色盲最友善     | 若色盲友善但對比不足，改深灰或加邊框 |

---

## 決策樹

```
發現對比度不足
├─ 是否可改文字色？
│  └─ YES → 調暗文字（策略 A）
├─ 是否可改背景色？
│  └─ YES → 改淺背景（策略 B）
├─ 兩者都可改？
│  └─ YES → 雙向調整（策略 C），保留設計感
├─ 文字色受限制（需保持特定顏色）？
│  └─ YES → 添加邊框/陰影（策略 D）
└─ 是特定狀態（禁用/懸停）？
   └─ YES → 狀態專用修復（策略 E）
```

---

## 驗證檢查清單

修復後必須進行以下驗證：

- [ ] 對比度 ≥ 4.5:1（正文）或 ≥ 3:1（大文字）
- [ ] 色盲模式測試通過（紅綠、藍黃色盲）
- [ ] 視覺層級保持（重要資訊仍看起來重要）
- [ ] 所有狀態檢查（常態、懸停、聚焦、禁用、活躍）
- [ ] 跨元件一致性（按鈕、卡片、列表、表格都符合）
- [ ] 螢幕閱讀器重讀（某些配置會影響朗讀）

---

## 相關資源

- [WCAG 2.2 — Color Contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)
- [WebAIM 對比度檢查器](https://webaim.org/resources/contrastchecker/)
- [Stark Figma 插件](https://www.getstark.co/)
- [色盲友善設計指南](https://www.color-blindness.com/2006/04/28/color-blindness-design-for-the-color-blind/)
