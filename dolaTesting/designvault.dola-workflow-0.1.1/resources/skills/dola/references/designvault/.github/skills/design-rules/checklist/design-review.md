# 設計檢查清單 (Design Review Checklist)

設計完成前的自查表。複製到 PR 中使用。

---

## 📖 使用說明

### 何時使用？
- **提交 PR 前** → 自查（確保 Hard 項全部通過）
- **Code Review 時** → Reviewer 參考（快速檢查是否符合規範）
- **設計簽核時** → 設計主管參考（確認所有層級的規則遵守）

### 如何使用？
1. 複製下方清單至 PR 描述
2. 逐項勾選 `[ ]` → `[x]`
3. Hard 項目全部 `[x]` → 可提交
4. Soft 項目有未勾選 → 在 PR 中說明理由

### 圖例
- **[HARD]** = 必須遵守，違反會被打回
- **[SOFT]** = 推薦，違反時需說明理由
- 🟢 = 綠燈，全部通過
- 🟡 = 黃燈，軟規則需審查
- 🔴 = 紅燈，硬規則必須修正

---

## ✅ 設計檢查清單

### 📏 Typography (排版)

#### Hard Rules

- [ ] **[HARD]** 所有文字 ≥ 12px
  - [ ] 正文確認
  - [ ] 標題確認
  - [ ] Label / 說明文字確認
  - [ ] 特殊小字（版本號等）確認

- [ ] **[HARD]** 色彩對比度符合要求
  - [ ] 正文 ≥ 4.5:1（黑文本）
  - [ ] 大字（18px+）≥ 3:1（如果用淺色）
  - [ ] UI 邊框 / 邊線 ≥ 3:1
  - _👉 用 [WebAIM Contrast Checker](https://webaim.org/resources/contrastchecker/) 驗證_

#### Soft Rules

- [ ] **[SOFT]** 字體大小層級（推薦使用預定義尺寸）
  - 違反時說明：___
  
- [ ] **[SOFT]** 行高充足（1.5 ~ 1.75 for body text）
  - 違反時說明：___

---

### 🎨 Color (色彩)

#### Hard Rules

- [ ] **[HARD]** 所有顏色來自系統色盤
  - [ ] 品牌色（brand/primary, brand/secondary...）
  - [ ] 語意色（semantic/error, semantic/success...）
  - [ ] 基礎色（base/100 ~ base/900）
  - [ ] 未使用自訂 hex 或 rgb 值

- [ ] **[HARD]** CTA 按鈕用品牌主色
  - [ ] 條件：「購買」「提交」「登錄」等主要行動
  - [ ] 色彩：`--color-brand-primary` 或 token 綁定
  - [ ] 附圖片：_[截圖或 Figma link]_

- [ ] **[HARD]** 語意色用途正確
  - [ ] Error 提示用 `--color-semantic-error` ✓
  - [ ] Success 提示用 `--color-semantic-success` ✓
  - [ ] Warning 用 `--color-semantic-warning` ✓
  - [ ] 未濫用語意色作為普通強調色

#### Soft Rules

- [ ] **[SOFT]** 中性色層級合理（base-900 for text, base-400 for disabled...）
  - 違反時說明：___

---

### 🔘 Radius (圓角)

#### Hard Rules

- [ ] **[HARD]** 所有圓角只使用允許的值
  - [ ] 4px ✓
  - [ ] 8px ✓
  - [ ] 16px ✓
  - [ ] 9999px（圓形）✓
  - [ ] 未使用其他值（2px, 6px, 10px, 12px...）
  
  _👉 在 Figma 中逐一檢查 Rectangle 的 Corner Radius 欄位_

---

### 📐 Spacing (間距)

#### Hard Rules

- [ ] **[HARD]** 所有間距是 4px 倍數
  - [ ] Padding: 4, 8, 12, 16, 20, 24, 32...
  - [ ] Margin: 4, 8, 12, 16, 20, 24, 32...
  - [ ] Gap (flex/grid): 4, 8, 12, 16, 20, 24, 32...
  - [ ] 未使用其他值（3px, 5px, 7px, 13px, 15px...）

  _👉 檢查所有間距相關的設定_

#### Soft Rules

- [ ] **[SOFT]** 間距組合有視覺節奏感
  - 例如：container padding 16px，內部元素 gap 8px
  - 違反時說明：___

- [ ] **[SOFT]** 相鄰元素的距離 > 元素內部距離
  - 違反時說明：___

---

### 🎗️ Component States (元件狀態)

#### Soft Rules

- [ ] **[SOFT]** 按鈕有明確的狀態變化
  - [ ] Normal state（內部一致）
  - [ ] Hover state（視覺反饋）
  - [ ] Disabled state（明確標示不可用）
  - [ ] Focus state（鍵盤導航，3px outline）
  
  _若未實現所有狀態，說明理由：___

- [ ] **[SOFT]** 表單欄位焦點有視覺反饋
  - [ ] Focus 時邊框色或 shadow 改變
  - [ ] 違反時說明：___

---

### 🖱 UX Pattern（互動設計）

#### Hard Rules（MUST）

- [ ] **[HARD]** 通知機制不使用原生 alert()
  - [ ] 確認無 `window.alert()`、`confirm()`、`prompt()` 呼叫
  - [ ] 所有通知使用 Toast / Dialog / Banner 等 UI 元件

- [ ] **[HARD]** 所有圖示使用 SVG 元件庫
  - [ ] 確認無 Emoji 字元作為圖示用途（❌ ✅ ⚠️ 等）
  - [ ] 所有 Icon 使用 SVG 元件，具有正確 aria-label

- [ ] **[HARD]** 表單下拉不使用原生 `<select>`
  - [ ] 確認無 `<select>`、`<option>` 標籤
  - [ ] 選擇元件使用元件庫 Select / DropdownMenu

- [ ] **[HARD]** 對話框底部按鈕靠右對齊
  - [ ] Dialog / Drawer 底部操作區使用 `justify-end`
  - [ ] 主要確認操作在最右側，取消在其左側

#### Soft Rules（SHOULD）

- [ ] **[SOFT]** 多情境展示使用 Tabs 元件（3 個以上情境）
  - 違反時說明：___

- [ ] **[SOFT]** 頁面標題採雙語格式（中文標題 (English Title)）
  - 違反時說明：___

- [ ] **[SOFT]** 副標題使用平實客觀語氣（無浮誇行銷語言）
  - 違反時說明：___

- [ ] **[SOFT]** 對比版面使用中立術語（「修改前／後」，不用「錯誤示範」）
  - 違反時說明：___

---

### ✨ Interaction (互動)

#### Soft Rules

- [ ] **[SOFT]** 過度效果（Transition）時長合理
  - 建議：Hover 150-200ms, Modal 300-400ms
  - 違反時說明：___（及實際時長：___ms）

- [ ] **[SOFT]** 動畫沒有連續閃爍（無癲癇風險）
  - 若有，應提供「關閉動畫」選項

---

### 📐 Layout (版式)

#### 自由空間（不需勾選）

以下項目完全自由，不受限制：
- ✅ 柵欄系統（2 column、3 column、自訂）
- ✅ 對齐方式（左、中、右、分散）
- ✅ 元素大小比例
- ✅ 視覺強調手法（背景色、邊框、陰影）

只需確保：仍遵守上面的 Hard Rules（對比度、間距倍數等）

---

## 🔍 完整檢查清單（可複製至 PR）

複製以下內容貼至 PR Description：

```markdown
## 🎨 Design Review Checklist

### ✅ Hard Rules (必須通過)
- [ ] Typography: 所有文字 ≥ 12px
- [ ] Typography: 對比度 ≥ 4.5:1 (body) / 3:1 (large)
- [ ] Color: 所有色彩來自系統色盤
- [ ] Color: CTA 按鈕用品牌主色
- [ ] Color: 語意色用途正確
- [ ] Radius: 只用 4 / 8 / 16 / 9999px
- [ ] Spacing: 所有間距 4px 倍數
- [ ] UX: 無 alert() / confirm() 通知
- [ ] UX: 圖示使用 SVG 元件庫（無 Emoji）
- [ ] UX: 無原生 `<select>` 元件
- [ ] UX: 對話框底部按鈕靠右對齊
### 🟡 Soft Rules (推薦)
- [ ] Typography: 使用預定義字體層級
- [ ] Spacing: 視覺節奏合理
- [ ] Component: 所有狀態都有視覺反饋
- [ ] Interaction: 過度時長合理（150-400ms）
- [ ] UX: 多情境展示用 Tabs（3 個以上情境）
- [ ] UX: 頁面標題雙語格式
- [ ] UX: 副標題語氣平實客觀
- [ ] UX: 對比版面術語中立（「修改前/後」）

### ✨ Notes
- 軟規則違反？說明理由：
- 設計稿連結：[Figma link]
- 其他註記：
```

---

## 🚨 Hard Rules 違反時

若發現硬規則違反：

```
Reviewer 留言：
「[HARD] 文字 10px < 最小 12px
 請改為 12px 或更大。」

設計師修正 → 重新提交 → approved
```

**Hard Rules 不允許例外。** 除非填寫正式的例外申請表（見 `exceptions.md`）。

---

## 🟡 Soft Rules 違反時

若發現軟規則違反但有理由：

```
Reviewer 留言：
「[SOFT] 間距 15px 推薦改為 12px 或 16px。
 若有特殊原因，請說明。」

設計師選項 A: 改為 16px ✓
設計師選項 B: 說明「Mobile responsive: 15px fits 2-col layout」
              → Reviewer: Approved ✓
```

**Soft Rules 允許例外，但需說明理由。**

---

## 📊 檢查清單統計

完成自查後，統計：

```
Hard Rules Total: 11
Hard Rules Passed: [ _/11 ]

Soft Rules Total: 8
Soft Rules Passed: [ _/8 ]

Overall: [ _/19 ]

Status:
🟢 全部通過 (可提交)
🟡 有軟規則待審查 (說明理由後可提交)
🔴 有硬規則違反 (必須修正)
```

---

## 💡 快速檢查技巧

### Figma 中快速檢查

1. **字體大小**：Design panel → 每個 Text 的 Size
2. **圓角**：每個 Rectangle 的 Corner Radius
3. **間距**：Padding / margin 欄位
4. **顏色**：確認用的是 Token 顏色，不是自定

### CSS / 代碼中快速檢查

```bash
# 找出所有非 4px 倍數的間距値
grep -r "padding|margin|gap" src/ | grep -v "4px\|8px\|12px\|16px..."

# 找出所有硬編碼的顏色（不用 CSS 變數）
grep -r "#[0-9a-f]\|rgb(" src/ | grep -v "var(--color"
```

---

## ❓ 常見問題

### Q: 我違反了軟規則，但覺得它不合理怎樣？

**A:**
1. 先說明理由（為什麼你的做法更好？）
2. Reviewer 同意 → 通過並記錄例外
3. 若多個設計師都想突破同一規則 → 考慮改規則本身

### Q: Hard Rule 真的完全不能例外？

**A:** 99% 不能。但若你有無障礙測試報告或業務至關重要的理由，可嘗試申請（見 `exceptions.md`）。預期被拒概率 > 90%。

### Q: 檢查清單太長，有簡版嗎？

**A:** 有。使用「完整檢查清單」區塊中的可複製版本。只有 13 項，快速勾選 2-3 分鐘即可。

---

## 相關資源

- **硬規則詳解**：`./rules-hard.md`
- **軟規則詳解**：`./rules-soft.md`
- **為什麼**：`./design-philosophy.md`
- **自由空間**：`./free-zone.md`
- **例外申請**：`./exceptions.md`
- **對比度檢查工具**：[WebAIM](https://webaim.org/resources/contrastchecker/)
