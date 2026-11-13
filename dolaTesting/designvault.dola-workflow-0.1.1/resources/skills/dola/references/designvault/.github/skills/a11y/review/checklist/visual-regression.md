# 視覺回歸檢查清單 (Visual Regression Checklist)

## 概述

修復無障礙問題時常見的視覺副作用。本清單幫助設計師與開發者快速識別修復過程中引入的新問題，確保無障礙改進不會傷害 UI/UX。

---

## 常見回歸類型與檢查

### 1. 焦點指示器引入的混亂 (Focus Indicator Regressions)

**問題描述**

- 為了增強焦點對比度，添加了過於粗厚或醒目的焦點框，導致介面看起來雜亂

**檢查項目**

- [ ] **焦點框大小** — 確保焦點框寬度 ≤ 4px
  - 過厚：`outline: 8px` → 會遮蓋鄰近元件
  - 適當：`outline: 2px` + `outline-offset: 2px`

- [ ] **焦點框顏色** — 不應與品牌主色過度競爭
  - 對比度檢查：與背景 ≥ 3:1（無障礙要求）
  - 視覺和諧：勿使用極端亮色 (如 #FF00FF)

- [ ] **焦點框位置** — 應位於元件邊界外，不應遮蓋內容
  - 使用 `outline-offset` 確保清晰邊界
  - 檢查：圓角按鈕、複選框、輸入框是否整齊

- [ ] **焦點消失** — Tab 切換時是否所有元件都有焦點指示
  - 測試工具：開啟 DevTools、Tab 逐個測試
  - 常見遺漏：`<div role="button">` 缺少焦點樣式

**修復建議**

```css
/* ✅ 推薦做法 */
button:focus {
  outline: 2px solid #0066cc;
  outline-offset: 2px;
}

/* ❌ 避免 */
button:focus {
  outline: 10px solid #00ff00; /* 過厚且顏色刺眼 */
}

/* ✅ 替代方案 (box-shadow) */
button:focus {
  box-shadow:
    0 0 0 2px white,
    0 0 0 4px #0066cc;
}
```

---

### 2. 顏色與對比度調整 (Color & Contrast Adjustments)

**問題描述**

- 為符合對比度要求，文字顏色變深、背景變淺，導致設計變得單調或失去視覺層級

**檢查項目**

- [ ] **文字顏色跨度過大** — 檢查最深文字 vs 最淺文字間的顏色是否過於極端
  - 測試：灰階列表，從深到淺應平滑遞進

- [ ] **背景變淡** — 若淺色背景適用於某區域，相鄰區域間是否有充分視覺分隔
  - 檢查：透過邊框、陰影、或顏色邊界分隔

- [ ] **強調色失效** — 若改淡强調色（如按鈕或狀態指示），是否仍能清晰辨認
  - 測試：色盲模式 (紅綠色盲)下該顏色是否仍可見

- [ ] **懸停/活躍狀態** — 狀態變化是否清晰
  - 修復前：可能只靠色差表示
  - 修復後：應搭配邊框、陰影或其他視覺信號

**修復建議**

| 問題       | 原修復             | 改進版本                               |
| ---------- | ------------------ | -------------------------------------- |
| 文字過淡   | 改用黑色 (#000)    | 深灰 (#222) + 加粗（font-weight: 600） |
| 按鈕色失效 | 改用大紅 (#FF0000) | 深紅 (#CC0000) + 強化邊框或陰影        |
| 背景過淺   | 改用白色 (#FFF)    | 淡灰 (#F5F5F5) + 邊框分隔              |
| 狀態難辨   | 增加文字           | 文字 + 時刻圖示 + 顏色                 |

---

### 3. 排版與間距變化 (Typography & Spacing Regressions)

**問題描述**

- 增加行高、調整字體或改變間距以改善可讀性，但導致排版不對稱或過於寬鬆

**檢查項目**

- [ ] **行高增加後的垂直對齊** — 容器高度是否相應調整
  - 測試：按鈕、卡片、列表項是否垂直對齊不整

- [ ] **段落間距** — 若增加段落邊距，是否導致過大間隙
  - 測試：連續段落間的視覺一致性

- [ ] **標題-內文距離** — 調整字體後，標題與內文間距是否合理
  - 檢查：不應過於緊湊或寬鬆，應形成視覺層級

- [ ] **表格行高** — 若改善行高，表格是否變得過於高大
  - 測試：表格密度、滾動體驗是否受影響

**修復建議**

```css
/* ❌ 直接增加行高導致垂直過寬 */
p {
  line-height: 2; /* 原本 1.5 */
  margin: 1.5rem; /* 有額外邊距 */
}
/* 結果：段落間距過大，難以掃讀 */

/* ✅ 調整容器高度，保持密度 */
p {
  line-height: 1.6;
  margin: 0; /* 清除預設邊距 */
}
.paragraph-space {
  margin-bottom: 1rem; /* 外層控制 */
}
```

---

### 4. 圖示與圖像變化 (Icon & Image Regressions)

**問題描述**

- 添加或修改圖示以改善無障礙性，但視覺風格不一致或導致介面混亂

**檢查項目**

- [ ] **圖示大小一致性** — 新增的無障礙圖示（聚焦指示、必填標記）是否與設計系統一致
  - 測試：比對尺寸、線條粗度、顏色飽和度

- [ ] **圖示密度** — 若添加多個圖示以增強無障礙性，是否導致介面過於複雜
  - 測試：眼動追蹤、使用者掃讀速度是否下降

- [ ] **Alt 文本圖示** — 若以圖示取代文字 (無障礙設計)，其視覺意義是否清晰
  - 測試：未看文本時，圖示是否能獨立表達意義

- [ ] **裝飾性圖示** — 新增的背景圖或裝飾是否干擾閱讀
  - 檢查：應標記為 `aria-hidden="true"`

**修復建議**

```html
<!-- ❌ 圖示風格不一致 -->
<label>
  <span style="font-size: 24px;">★</span>
  <!-- 過大、細線 -->
  <input type="checkbox" />
  必填
</label>

<!-- ✅ 圖示一致、標籤清晰 -->
<label>
  <input type="checkbox" aria-required="true" />
  <span class="required-marker">*</span>
  <!-- 4px，使用設計 token -->
  必填
</label>

<style>
  .required-marker {
    color: #cc0000;
    font-weight: bold;
    margin-left: 0.25rem;
  }
</style>
```

---

### 5. 動畫與過度效果 (Animation & Transition Regressions)

**問題描述**

- 為了改善焦點指示，添加了過度、淡入淡出或其他動畫，但對某些使用者造成不適 (前庭障礙)

**檢查項目**

- [ ] **減速動畫** — 檢查是否設置 `prefers-reduced-motion` 媒體查詢
  - 必須提供：`@media (prefers-reduced-motion: reduce)` 版本（無動畫或瞬間）

- [ ] **動畫持續時間** — 焦點動畫不應超過 200ms
  - 過長：導致感官不適，尤其是懸停狀態

- [ ] **閃爍** — 任何焦點或狀態變化都不應超過，次/秒（無障礙紅線）
  - 測試工具：檢查 CSS 中是否有 `animation`

**修復建議**

```css
/* ✅ 支援減速偏好 */
button:focus {
  outline: 2px solid #0066cc;
  outline-offset: 2px;
  transition: outline 0.15s ease-out;
}

@media (prefers-reduced-motion: reduce) {
  button:focus {
    transition: none; /* 移除動畫 */
  }
}

/* ❌ 避免 */
button {
  animation: pulse 2s infinite; /* 無限動畫 */
}
```

---

### 6. 響應式與佈局當機 (Responsive & Layout Regressions)

**問題描述**

- 為支援 200% 縮放而調整佈局，但在原始倍率下排版混亂

**檢查項目**

- [ ] **100% 縮放下的排版** — 原始尺寸是否保持對齐
  - 測試：Chrome 縮放回 100%

- [ ] **200% 縮放下的排版** — 所有元件是否仍在視口內
  - 測試：應無水平滾動（WCAG 2.5.4）

- [ ] **120% 縮放（常見視力減弱使用者）** — 是否有中間當機點
  - 測試：滑塊測試 100% → 120% → 150% → 200%

- [ ] **小螢幕** — 200% 縮放在 320px 寬度下是否可用
  - 測試工具：Chrome DevTools，設定 viewport 320px width

**修復建議**

```css
/* ✅ 響應式設計檢查清單 */
@media (min-width: 320px) {
  /* 行動 */
  body {
    font-size: 14px;
  }
  main {
    padding: 1rem;
  }
}

@media (min-width: 768px) {
  /* 平板 */
  body {
    font-size: 16px;
  }
  main {
    padding: 2rem;
  }
}

@media (min-width: 1024px) {
  /* 桌面 */
  body {
    font-size: 18px;
  }
  main {
    padding: 4rem;
  }
}

/* 縮放測試 */
html {
  font-size: 16px; /* 基準 */
  /* 200% 縮放 = 32px，檢查是否溢出 */
}
```

---

### 7. 表單與互動延遲 (Form & Interaction Regressions)

**問題描述**

- 為改善無障礙的表單驗證而添加實時反饋，但導致延遲感或不必要的視覺轟炸

**檢查項目**

- [ ] **驗證延遲** — 錯誤提示是否立即出現或有不必要延遲
  - 檢查：應在 200-300ms 內回應（感知瞬間）

- [ ] **視覺反饋密度** — 每個欄位是否同時彈出多個提示（顏色、文字、圖示）
  - 測試：是否導致視覺過載

- [ ] **邊框/強調顏色** — 錯誤欄位邊框是否過於顯眼
  - 對比度：應 ≥ 3:1，但不應破壞整體設計

- [ ] **標籤與幫助文本** — 若添加額外標籤說明欄位用途，是否造成擁擠
  - 測試：視覺空間是否合理分配

**修復建議**

```html
<!-- ❌ 過度反饋 -->
<label>姓名 <span style="color: red;">（必填）</span></label>
<input aria-required="true" style="border: 3px solid red;" />
<span style="color: red; font-size: 12px;">❌ 此欄位為必填且不能為空</span>
<span style="display: block; color: #999;">請輸入您的全名，不可為空白</span>

<!-- ✅ 適當反饋 -->
<label for="name"> 姓名 <span aria-label="required">*</span> </label>
<input id="name" aria-required="true" aria-describedby="name-error" />
<span id="name-error" style="color: #cc0000; display: none;">
  姓名不能為空
</span>

<style>
  input:invalid {
    border: 2px solid #cc0000;
  }
</style>
```

---

## 檢查流程 (Checklist Process)

### 修復前備份

1. 【必做】截圖原始設計（100%、120%、200% 縮放）
2. 【必做】記錄原始色值、字體、間距
3. 【必做】列出原始功能清單

### 修復後驗證

1. **色彩檢查** — 對比度工具掃描
2. **排版檢查** — 量測字體、行高、間距 vs 原始
3. **焦點檢查** — 逐個元件 Tab 測試
4. **響應式檢查** — 100% / 120% / 200% 蒐放測試
5. **互動檢查** — 懸停、聚焦、活躍狀態視覺反饋
6. **螢幕閱讀器** — NVDA 或 VoiceOver 驗證
7. **使用者反饋** — 請原始設計師確認視覺改變是否可接受

---

## 快速參考

| 回歸類型 | 症狀                 | 5 分鐘快檢                    |
| -------- | -------------------- | ----------------------------- |
| 焦點混亂 | 焦點框過厚或無焦點   | Tab 逐個元件检查              |
| 對比過度 | 文字過黑或背景過淺   | 比記錄的原始色值              |
| 排版當機 | 間距過寬或行高過大   | 量測行高 vs 原始              |
| 圖示衝突 | 新圖示與舊風格不符   | 視覺檢查風格一致性            |
| 動畫不適 | 焦點/懸停有晃動      | 檢查 CSS animation 時間       |
| 響應混亂 | 200% 縮放時排版當機  | Chrome DevTools 200% 縮放測試 |
| 反饋過度 | 多個紅色警告同時出現 | 檢查驗證提示數量              |

---

## 相關資源

- [WCAG 2.2 — Visual Presentation](https://www.w3.org/WAI/WCAG22/Understanding/visual-presentation.html)
- [MDN — Reduced Motion](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion)
- [WebAIM — Motion & Animation](https://webaim.org/articles/animation/)
- [A11y Project — Visual Testing](https://www.a11yproject.com/posts/visual-testing/)
