# page-generator — 切版頁面產生器

舊案專用的 Nunjucks + Bootstrap 5 頁面產生器。用於延伸既有切版風格，**不適用於 Vue 3 + Tailwind + PrimeVue 新案**。

## 什麼時候用

收到設計稿，要開始切一個新頁面時。

## 給什麼材料

- 頁面需求描述，或欄位清單

## 在 Copilot 裡說什麼

```
請幫我建一個「公告管理」頁面，包含搜尋欄、列表、分頁
```

## 會拿到什麼

符合專案現有切版風格的 Nunjucks HTML，優先重用現有 class。

## 快速開始

在 Copilot Chat 中輸入：

```
請幫我建一個「XXX」頁面，包含：
- [描述搜尋區欄位]
- [描述列表/表單欄位]
- [其他需求]
```

## 支援的頁面類型

| 類型     | 說明                           |
| -------- | ------------------------------ |
| 列表頁   | 搜尋表單 + 資料表格 + 分頁     |
| 表單頁   | 資料輸入欄位 + 提交按鈕       |
| 詳情頁   | 步驟條 + 多區塊 + 左右分欄    |
| 儀表板   | 統計卡片 + 圖表/列表          |

> 💡 每種頁面類型的結構範例請見 [references/page-patterns.md](references/page-patterns.md)。引入專案後，請填入你的實際參考頁面檔名。

## 技術棧

- **模板引擎**：Nunjucks（extends / block / include）
- **CSS 框架**：Bootstrap 5
- **圖示**：Font Awesome 6

> 💡 色彩系統請依專案自訂，於 [references/class-inventory.md](references/class-inventory.md) 中填入你的自訂色彩 class。

## 引入專案後的客製化

將此 Skill 複製到你的專案後，**必須**完成以下調整：

1. **`references/page-patterns.md`** — 填入你專案的現有頁面清單與結構模式
2. **`references/class-inventory.md`** — 填入你專案的自訂 CSS class 清單
3. **`SKILL.md`** — 修改 `activeNav` 對照表、色彩系統、模板繼承結構

詳見 [SETUP-FOR-OTHER-PROJECTS.md](SETUP-FOR-OTHER-PROJECTS.md)。

## 詳細文檔

- 📖 完整規範：[SKILL.md](SKILL.md)
- 📋 頁面模式（範本）：[references/page-patterns.md](references/page-patterns.md)
- 📦 Class 清單（範本）：[references/class-inventory.md](references/class-inventory.md)
