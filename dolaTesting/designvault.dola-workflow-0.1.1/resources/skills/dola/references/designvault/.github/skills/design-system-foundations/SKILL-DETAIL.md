---
name: design-system-foundations-detail
description: 設計稿審核基準的完整檢查清單、更新規則與基準缺口說明。
caller: la-design
---

# design-system-foundations — 設計稿審核基準

## Interface

**Inputs:**

- `purpose` (`string`, required): "provide-tokens" | "validate-design" | "list-specs"
- `designScans` (`array[string]`, optional): 設計稿圖片路徑（用於 validate-design）

**Outputs:**

- `tokens` (`object`): Design Tokens JSON（W3C DTCG 格式）
- `specs` (`array`): 既有設計稿清單與路徑
- `validation` (`object`, optional): 設計稿驗證結果（validate-design 時）

**Preconditions:**

- tokens.json 檔案存在
- 既有設計稿目錄可存取

---

## 使用方式

`la-design` 執行 Pass 2 審查時，載入以下資料作為比對基準：

1. `design-system-tokens.json` — 數值基準（色彩、字體、間距、圓角、陰影）
2. 使用者當次提供的設計圖或 Figma 畫面 — 視覺比對對象（本 repo 未收錄設計稿圖檔）

---

## 資料結構

```text
.github/skills/design-system-foundations/
├── SKILL.md
├── SKILL-DETAIL.md
└── design-system-tokens.json
```

---

## 審核檢查清單

收到使用者設計圖片後，依序檢查以下項目。
每項標記嚴重度：🔴 Block（必須修正）/ 🟡 Suggest（建議修正）/ 🟢 Noted（記錄存查）。

### 1. 色彩合規

| 項目 | 說明 | 嚴重度 |
| --- | --- | --- |
| 色階存在性 | 使用的色彩是否存在於 tokens 定義的色階中 | 🔴 Block |
| 主色用途 | Color01 Teal Green 使用是否正確 | 🔴 Block |
| 輔助色用途 | Color02 Orange 使用是否正確 | 🟡 Suggest |
| 語意色用途 | success/warning/error/info 是否符合語意 | 🔴 Block |
| 灰階層次 | 前景/背景對比是否合理 | 🟡 Suggest |
| 無硬寫色值 | 不得出現硬寫 HEX / RGB，須使用 CSS 變數 | 🔴 Block |

### 2. 字體規範

| 項目 | 說明 | 嚴重度 |
| --- | --- | --- |
| 字型 | 是否為 Noto Sans TC | 🔴 Block |
| 字級 | 是否符合 token 定義的階層（h1–caption） | 🟡 Suggest |
| 字重 | Regular 400 / Medium 500 / Bold 700 是否合理 | 🟡 Suggest |
| 行高 | 是否適當 | 🟢 Noted |
| Body text 一致性 | 全頁不混用 14 / 15 / 16px | 🔴 Block |
| 標題層級區分 | h1 > h2 > h3 大小或粗細有明顯差異 | 🟡 Suggest |
| 小字一致性 | Caption / label 全頁使用同一規格 | 🟡 Suggest |
| 粗體使用 | 只用於強調，不作裝飾 | 🟢 Noted |

### 3. 間距與格線

| 項目 | 說明 | 嚴重度 |
| --- | --- | --- |
| 8px 格線 | 間距遵循 4/8/12/16/20/24/32/40/48/64px | 🟡 Suggest |
| 元件間距一致 | 同類元件之間的間距一致 | 🔴 Block |
| 頁面邊距 | 邊距是否合理 | 🟡 Suggest |
| 元件內 padding | 同類元件使用同一 padding | 🔴 Block |
| 區塊 vs 元件間距 | 兩者有明顯差異（如 8px vs 32px） | 🟢 Noted |

### 4. 元件一致性

| 項目 | 說明 | 嚴重度 |
| --- | --- | --- |
| 按鈕樣式 | 是否與 Button.png 規範一致 | 🔴 Block |
| 表單元件風格 | 風格是否統一 | 🟡 Suggest |
| 圓角值 | 是否為規範值（4/8/12/9999px） | 🟡 Suggest |
| 同類圓角一致 | 所有 Button 使用同一 border-radius | 🔴 Block |
| 跨元件圓角區分 | Card ≠ Button ≠ Tag，各自內部一致 | 🟡 Suggest |
| 巢狀圓角補償 | 內層 r = 外層 r − padding | 🟡 Suggest |
| pill vs. rounded | 同一設計稿不混用 | 🟢 Noted |
| 陰影使用 | 是否合理、使用 token 定義 | 🟢 Noted |

### 5. 狀態完整性

| 狀態 | 說明 | 嚴重度 |
| --- | --- | --- |
| Hover | 有明確視覺回饋（背景變色 / 陰影 / 透明度） | 🔴 Block |
| Focus | 鍵盤焦點環存在，且獨立於 Hover 樣式 | 🔴 Block |
| Active / Pressed | 與 Hover 略有差異（加深 / 縮放） | 🟡 Suggest |
| Selected | 列表 / Tab / 選項有清晰選中樣式 | 🟡 Suggest |
| Disabled | opacity 40–50%，全頁一致處理 | 🟡 Suggest |
| Error | 有明確錯誤狀態設計 | 🔴 Block |
| Loading | 有載入中狀態 | 🟡 Suggest |
| Empty | 有空資料狀態 | 🟡 Suggest |

### 6. 陰影與視覺層級

| 項目 | 說明 | 嚴重度 |
| --- | --- | --- |
| 浮層陰影 | Tooltip / Dropdown / Modal 有 elevation shadow | 🟡 Suggest |
| 層級遞增 | Modal > Dropdown > Card | 🟡 Suggest |
| 裝飾陰影 | 平面設計不加裝飾陰影 | 🟢 Noted |

### 7. 圖示使用

| 項目 | 說明 | 嚴重度 |
| --- | --- | --- |
| filled vs. outline | 同一頁面 / 元件統一風格，不混用 | 🟡 Suggest |
| 圖示大小 | 與文字大小對應（16px 文字搭配 16–20px 圖示） | 🟡 Suggest |
| 垂直對齊 | 圖示與文字垂直置中 | 🟢 Noted |

### 8. 無障礙基本檢查

| 項目 | 說明 | 嚴重度 |
| --- | --- | --- |
| 文字對比度 | 文字與背景色對比度 ≥ 4.5:1 | 🔴 Block |
| 可互動元素辨識 | 有明確視覺辨識 | 🔴 Block |
| 非色彩標記 | 必填欄位有非色彩的標記方式 | 🟡 Suggest |

---

## Tokens 更新規則

審核完成後，依據設計稿中觀察到的內容更新 `design-system-tokens.json`：

- **新增 token**：設計稿中出現但 JSON 尚未收錄的色彩、字級、間距等
- **修正推斷值**：將 `$status: "inferred"` 的值修正為設計稿確認的正式值
- **標記來源**：更新 `$audit.sources` 陣列，記錄新讀取的設計稿檔名
- **更新日期**：更新 `$audit.date`
- **不刪除**：不主動刪除既有 token，僅新增或修正

---

## Design Tokens 摘要（基準狀態）

| 類別 | 狀態 | 說明 |
| --- | --- | --- |
| 色彩 — 主色 (Teal Green) | ✅ 已定義 | Color01, 100–900 共 9 階 |
| 色彩 — 輔助色 (Orange) | ✅ 已定義 | Color02, 100–900 共 9 階 |
| 色彩 — 灰階 | ✅ 已定義 | Gray 100–900 + Black/White |
| 色彩 — 語意色 | ⚠️ 部分 | success/warning/error/info，缺 light/dark 變體 |
| 字體 | ⚠️ 推斷 | Noto Sans TC，從 UI 觀察推斷 |
| 間距 | ⚠️ 推斷 | 8px 基準格線，從 UI 觀察推斷 |
| 圓角 | ⚠️ 推斷 | 4/8/12px，從 UI 觀察推斷 |
| 陰影 | ⚠️ 推斷 | low/medium/high 三階 |

> 整體設計系統完整度約 18%（2026-05-07 建立基準時評估）。色彩有正式定義，其餘為推斷值。
> 審核時，推斷值標記為「建議遵循」而非「強制違規」。

---

## 已知基準缺口

以下為基準設計稿本身的已知缺口，審核時需注意：

- 按鈕規範缺少互動狀態（hover/active/focus/disabled/loading）
- 語意色缺少 light/dark 變體
- 背景色/前景色配對未定義
- 深色模式未定義
- 無障礙對比度未正式驗證
