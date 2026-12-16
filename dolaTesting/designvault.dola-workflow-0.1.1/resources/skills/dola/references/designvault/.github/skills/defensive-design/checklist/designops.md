# DesignOps 維護性檢查

做得好的 UI，不只對使用者友好，對開發者與 AI 也要友好。  
維護性差的設計系統，會隨時間累積技術債，讓每次修改都是冒險。

---

## 1. Token 化程度

### 背景

Design Tokens 是設計系統的核心語彙。當顏色、間距、字體全部通過 Token 管理時，設計師修改主題只需改 Token，工程師不需要去每個元件逐一修改。

### 審查問題

- [ ] 所有顏色是否使用 Design Token（而非 hard-coded 色碼如 `#3B82F6`）？
- [ ] 所有間距是否使用 Token（如 `spacing-4` 而非 `16px`）？
- [ ] 字體大小、字重、行高是否使用 Typography Token？
- [ ] 圓角、陰影是否使用 Token？
- [ ] 互動狀態（hover、focus、active、disabled）的顏色是否通過 Token 定義？

### 違規識別（從 code 觀察）

```css
/* ❌ Hard-coded 值 */
color: #3b82f6;
padding: 16px 24px;
font-size: 14px;
border-radius: 8px;
box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);

/* ✅ Token 化 */
color: var(--color-primary-500);
padding: var(--spacing-4) var(--spacing-6);
font-size: var(--text-sm);
border-radius: var(--radius-md);
box-shadow: var(--shadow-md);
```

### Token 化等級

| 等級             | 描述                                      | 分數 |
| ---------------- | ----------------------------------------- | ---- |
| ✅ 完整 Token 化 | 90%+ 的樣式屬性通過 Token 定義            | 高   |
| ⚠️ 部分 Token 化 | 顏色有 Token，間距/字體仍有 hard-coded    | 中   |
| ❌ 幾乎無 Token  | 大量 hard-coded 值，或 Token 定義後未使用 | 低   |

---

## 2. 組件化率

### 背景

重複使用設計系統元件，能確保視覺一致性，降低 bug 風險，並讓未來的設計更新能自動套用到所有使用該元件的地方。

### 審查問題

- [ ] 按鈕是否使用設計系統的 Button 元件（而非自製的 div + click handler）？
- [ ] 表單欄位是否使用 Input、Select、Checkbox 等標準元件？
- [ ] 對話框是否使用 Modal / Dialog 元件（而非自製的 overlay）？
- [ ] 通知提示是否使用 Toast / Alert 元件？
- [ ] 載入狀態是否使用 Skeleton / Spinner 元件？
- [ ] 如果有「相似但微調」的元件版本，是否通過 variant / prop 實現而非複製元件？

### 組件化率計算

```
組件化率 = 使用設計系統元件的 UI 元素數 / 總 UI 元素數 × 100%

目標：> 80%
警告：60-80%
危險：< 60%
```

### 常見反模式

```
❌ 複製貼上 Button 元件的 HTML/CSS，再手動修改樣式
❌ 用 styled-components 重新包一個「CustomButton」，只改了 padding
❌ 同樣的 Modal 在不同頁面有 3 個不同實作
❌ Icon 使用不一致（有的用 Heroicons，有的用 Font Awesome，有的用自製 SVG）

✅ 所有按鈕都用 PrimeVue 的 Button 元件，透過 severity / outlined / size prop 控制樣式
✅ 需要特殊樣式時，透過 CSS 變數覆蓋 Token 而非複製元件
```

---

## 3. 規範一致性（可預測性）

### 背景

一個健康的設計系統，讓工程師在實作時能「猜出」正確答案——因為同類行為在整個產品中是一致且可預測的。

### 審查問題

**按鈕與操作**

- [ ] 主要行動按鈕（Primary）、次要按鈕（Secondary）、危險按鈕（Danger）的使用時機是否一致？
- [ ] 同一頁面上是否只有一個 Primary Button（或明確的主要 CTA）？

**彈窗行為**

- [ ] Modal 的關閉方式是否一致（點擊遮罩、按 ESC、點關閉按鈕）？
- [ ] 確認/取消按鈕的位置與文案在全產品是否一致？

**導覽結構**

- [ ] 麵包屑 / 頁面標題 / 返回按鈕在所有層級頁面的位置是否一致？
- [ ] 空白頁面、列表頁、詳情頁的版型結構是否有規律？

**表單行為**

- [ ] 必填欄位的標示方式是否一致（\* 號位置、顏色、說明方式）？
- [ ] 驗證的觸發時機是否一致（onChange、onBlur、onSubmit）？
- [ ] 儲存/取消按鈕的位置（頁面底部 vs. 頂部工具列）是否一致？

**文案風格**

- [ ] 系統中的 CTA 用語是否一致（「新增」vs「建立」vs「加入」的使用邊界是否有定義）？
- [ ] 成功 / 錯誤 / 確認訊息的語氣是否一致（正式語氣 vs. 親切語氣）？

### 一致性評估

| 面向 | 問題                       | 分數 |
| ---- | -------------------------- | ---- |
| 按鈕 | 主/次/危險按鈕使用一致     | /10  |
| 彈窗 | 關閉行為、按鈕位置一致     | /10  |
| 導覽 | 麵包屑、返回、頁面結構一致 | /10  |
| 表單 | 必填標示、驗證時機一致     | /10  |
| 文案 | CTA 用語、訊息語氣一致     | /10  |

**總覽評估**：

- 45-50：✅ 高度一致，設計系統健康
- 30-44：⚠️ 部分不一致，需要建立規範文件
- < 30：❌ 一致性低，建議進行設計稽核
