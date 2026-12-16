# 響應式斷點驗證清單 (Responsive Breakpoints Verification)

**背景**：DesignVault 採用 Tailwind CSS 標準斷點。本清單驗證所有斷點上的 RWD 合規性。

---

## Tailwind 標準斷點參考

| Breakpoint | Min-Width | 裝置類型 | 應用場景 |
|-----------|-----------|---------|----------|
| **sm** | 640px | 手機 (橫屏) | iPhone 12/13/14 橫向 |
| **md** | 768px | 平板 (直屏) | iPad 直向評價 |
| **lg** | 1024px | 平板 (橫屏) / 小筆電 | iPad 橫向 / 13"筆電 |
| **xl** | 1280px | 筆電 | 14-15" 筆電 |
| **2xl** | 1536px | 桌面 / 寬螢幕 | 16" 筆電 / 4K 螢幕 |

---

## A. sm (320px - 639px) — 手機直屏

**最重要**：這是 Mobile-First Indexing 的主要索引斷點。

### 佈局與文字

- [ ] **文字是否在 320px 寬度下完整顯示（不需水平滾動）？**
  - 測試：在 DevTools 設定寬度為 320px
  - ✅ 所有文字應能讀取（可能換行，但不截斷）
  - ❌ 不應出現水平滾動條

- [ ] **按鈕、输入框是否可點擊（≥ 44x44px）？**
  - ✅ 主要互動元素應清晰可點
  - ❌ 禁止：太小按鈕導致誤觸

- [ ] **圖片是否完全顯示（寬度 = 100% 容器）？**
  ```vue
  <!-- ✅ GOOD -->
  <img src="photo.jpg" class="w-full h-auto" />
  
  <!-- ❌ BAD: 圖片超出邊界 -->
  <img src="photo.jpg" class="w-[1200px]" />
  ```

### 導航與選單

- [ ] **導航選單是否使用漢堡選單或摺疊？**
  - ✅ `hidden md:flex` (手機隱藏，平板顯示)
  - ✅ 或使用 Drawer / Accordion 隱喻組件

- [ ] **固定標籤列（Bottom Navigation）是否佔用過多空間？**
  - ✅ 應佔 < 15% 螢幕高度
  - ❌ 禁止：標籤列過高導致內容區域過小

---

## B. md (768px - 1023px) — 平板直屏

### 佈局轉換

- [ ] **在 md 斷點是否引入多欄佈局？**
  ```vue
  <!-- ✅ GOOD: 從單欄轉向雙欄 -->
  <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
    <div>Column 1</div>
    <div>Column 2</div>
  </div>
  ```

- [ ] **側邊欄是否在 md 跳出（之前可能折疊）？**
  - ✅ 例：`hidden md:block` 顯示側邊欄
  - ✅ 或側邊欄內容改為頂部導航

### 內容佈局

- [ ] **卡片佈局是否從 1 欄轉為 2 欄或更多？**
  ```vue
  <!-- ✅ GOOD -->
  <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
    <Card />
    <Card />
    <Card />
  </div>
  ```

- [ ] **行長是否仍在 50-75 字元範圍（即使 2 欄）？**
  - 若 2 欄導致行長 > 80 字元，應增加 padding 或調整 gap

---

## C. lg (1024px - 1279px) — 平板橫屏 / 小筆電

### 視覺優化

- [ ] **是否開始展示更多視覺細節？**
  - ✅ 例：懸停效果、進階動畫
  - ✅ 例：文章兩側額外的相關連結

- [ ] **圖片尺寸是否適當放大（對應 1024px 螢幕）？**
  - ✅ 路徑圖片 `lg:w-64` (256px)
  - ❌ 不應超小（< 100px）

---

## D. xl (1280px - 1535px) — 筆電

### 標準設計檢查點

- [ ] **最大寬度容器是否 ≤ 1400px？**
  ```vue
  <!-- ✅ GOOD -->
  <div class="max-w-7xl mx-auto">
    <!-- 內容 -->
  </div>
  
  <!-- ❌ BAD: 跨越全螢幕 -->
  <div class="w-full">
    <!-- 內容 -->
  </div>
  ```

- [ ] **是否出現 3+ 欄佈局？**
  - ✅ 可有多欄內容
  - ✅ 確保行長 < 75 字元

---

## E. 2xl (1536px+) — 寬螢幕 (Calm UI)

**特別注意**：Calm UI 原則要求大螢幕上內容仍應受限，不向邊界擴張。

### 內容寬度限制

- [ ] **主要內容是否限制在 max-w-[900px]？**
  ```vue
  <!-- ✅ GOOD: Calm UI 原則 -->
  <article class="max-w-[900px] mx-auto px-20">
    <!-- 文章內容 -->
  </article>
  
  <!-- ❌ BAD: 內容跨越全螢幕 -->
  <article class="w-full px-4">
    <!-- 文章內容，行長 > 150 字元 -->
  </article>
  ```

- [ ] **兩側白邊（px）是否足夠大？**
  - ✅ 推薦 `px-20` (80px 或更多)
  - ✅ 或使用 `lg:px-40` 從 1024px 開始增加

- [ ] **邊欄內容（如相關文章）是否在兩側均勻分佈？**
  ```vue
  <!-- ✅ GOOD: 兩側對稱 -->
  <div class="grid grid-cols-3 gap-8 2xl:px-20">
    <aside>Related</aside>
    <article class="max-w-[900px]">Main Content</article>
    <aside>Related</aside>
  </div>
  ```

---

## F. 跨斷點一致性檢查

### 無佈局破損

- [ ] **從 sm → md 轉換時是否有明顯跳躍（如文字突然擴大）？**
  - ✅ 應平滑過渡
  - ❌ 避免：sm 文字 12px，md 文字 24px（跳躍感太強）

- [ ] **任何斷點間是否出現水平滾動？**
  - ❌ 禁止：任何斷點都不應有水平滾動

- [ ] **圖片在斷點轉換間是否保持寬高比？**
  ```vue
  <!-- ✅ GOOD: 始終保恆寬高比 -->
  <img src="photo.jpg" class="aspect-video w-full h-auto" />
  ```

### 內容連續性

- [ ] **摺疊元素（Accordion / Collapse）是否在所有斷點上一致工作？**
  - ✅ 展開/摺疊行為應相同
  - ❌ 禁止：sm 上自動展開，md 上自動摺疊

### 視覺層級

- [ ] **標題層級與字體大小在各斷點是否邏輯一致？**

  | 元素 | sm | md | lg | xl | 2xl |
  |------|----|----|----|----|-----|
  | H1 | 20px | 24px | 28px | 32px | 36px |
  | H2 | 16px | 18px | 20px | 24px | 28px |
  | 本文 | 12px | 13px | 14px | 16px | 16px |

---

## G. 響應式特殊情況

### 表格響應式

- [ ] **表格在 md 以下是否改版為卡片格式？**
  ```vue
  <!-- ❌ BAD: 表格在小螢幕上溢出 -->
  <table>
    <tr>
      <td>Col1</td><td>Col2</td><td>Col3</td>
    </tr>
  </table>
  
  <!-- ✅ GOOD: 改為卡片 -->
  <div class="md:hidden">
    <div class="card">
      <strong>Col1:</strong> Value
      <strong>Col2:</strong> Value
      <strong>Col3:</strong> Value
    </div>
  </div>
  
  <table class="hidden md:table">
    <!-- 原始表格 -->
  </table>
  ```

### 網格與間距

- [ ] **網格欄間距（gap）是否在各斷點調整合理？**
  ```vue
  <!-- ✅ GOOD: 根據螢幕寬度調整 gap -->
  <div class="grid grid-cols-1 gap-2 md:gap-4 lg:gap-8">
    <div>Item 1</div>
    <div>Item 2</div>
  </div>
  ```

### 影片與嵌入式框架

- [ ] **iframe 是否在所有斷點上保持寬高比？**
  ```vue
  <!-- ✅ GOOD -->
  <div class="aspect-video">
    <iframe src="..." class="w-full h-full"></iframe>
  </div>
  ```

---

## 檢查方法

### 使用 DevTools 模擬

```bash
1. 開啟 Chrome DevTools (F12)
2. 點擊 "Toggle device toolbar" (Ctrl+Shift+M)
3. 逐一測試各斷點：
   - sm: 640px (設為裝置寬度)
   - md: 768px
   - lg: 1024px
   - xl: 1280px
   - 2xl: 1536px
4. 捲動每個頁面，確認無 layout shift 或溢出
```

### 自動化測試

```vue
<!-- 使用 ResizeObserver.js 定期檢查 breakpoint -->
import { useState, useEffect } from 'react';

function useBreakpoint() {
  const [bp, setBp] = useState('sm');
  
  useEffect(() => {
    const checkBp = () => {
      const w = window.innerWidth;
      if (w >= 1536) setBp('2xl');
      else if (w >= 1280) setBp('xl');
      else if (w >= 1024) setBp('lg');
      else if (w >= 768) setBp('md');
      else setBp('sm');
    };
    
    window.addEventListener('resize', checkBp);
    checkBp();
    return () => window.removeEventListener('resize', checkBp);
  }, []);
  
  return bp;
}
```

---

## 報告樣板

```markdown
### Responsive Breakpoint Verification

| 斷點 | 主要測試 | 結果 | 備註 |
|------|--------|------|------|
| sm (320px) | 單欄 / 漢堡選單 / 按鈕 ≥44px | ✅ Pass | 所有文字可讀，無溢出 |
| md (768px) | 雙欄導入 / 側邊欄開啟 | ✅ Pass | 平順過渡 |
| lg (1024px) | 進階視覺細節 | ✅ Pass | 圖片尺寸適當 |
| xl (1280px) | 標準多欄 | ✅ Pass | 行長 < 75 字元 |
| 2xl (1536px) | Calm UI / max-w-[900px] | ⚠️ Warning | 兩側 px-20 留白，但內容寬度可更限制 |

### 特殊發現

🟢 **Low Priority**:
- 2xl 下主要內容寬度建議調整至 max-w-[850px] 以保持 Calm UI 原則

**決策**: ✅ Pass — 所有斷點檢驗通過 RWD 合規標準
```

