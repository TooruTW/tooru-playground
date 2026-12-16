# 頁面模式參考表

本文件記錄專案中所有現有頁面的結構模式，供 Page Generator Skill 在產出新頁面時作為參考。

> ⚠️ **TODO**：引入專案後，請依你的專案填入實際的頁面清單與 `activeNav` 對應值。

---

## 頁面總覽

<!-- 請依你的專案頁面填入以下表格 -->

| 檔案名稱                       | 類型   | 頁面標題                         | activeNav                 |
| ------------------------------ | ------ | -------------------------------- | ------------------------- |
| `login.html`                   | 登入頁 | 登入                             | -                         |
| `index.html`                   | 儀表板 | 首頁                             | `index`                   |
| `user-list.html`               | 列表頁 | 會員管理                         | `user-list`               |
| `user-detail.html`             | 詳情頁 | 會員詳細資料                     | `user-list`               |
| `user-form.html`               | 表單頁 | 新增會員                         | `user-list`               |
| `settings.html`                | 表單頁 | 系統設定                         | `settings`                |

> 💡 以上為範例，請替換為你的實際頁面。

---

## 模式 A：列表頁

**代表頁面**：（請填入你專案的列表頁檔名，如 `user-list.html`）

**結構順序**：

```
1. 頁面標題區       bg-white rounded-4 p-md-4 p-3 mb-4
   └─ h2 + breadcrumb
2. 搜尋表單         form.p-3.bg-white.rounded-4.mb-4
   └─ row > col-md-6.col-lg-3（每個欄位）
   └─ hr + 按鈕列（text-end）
3. 資料表格         bg-white rounded-4 p-3 mb-5
   └─ table-responsive > table.table.table-striped
   └─ pagination
```

**搜尋表單欄位配置**：每列最多 4 欄（`col-lg-3`），平板 2 欄（`col-md-6`）

**表格操作欄**：使用 `btn py-0 link-primary` + Font Awesome icon
（若專案有自訂連結色彩 class，請替換 `link-primary`）

**按鈕配置**：
- 查詢：`btn btn-primary rounded-3 hover me-1 px-3` + `fa-search` icon
- 列出全部：`btn btn-secondary rounded-3 hover px-3`

> 💡 若專案使用自訂按鈕色彩 class，請替換 `btn-primary`。

---

## 模式 B：表單頁

**代表頁面**：（請填入你專案的表單頁檔名，如 `user-form.html`）

**結構順序**：

```
1. 頁面標題區       bg-white rounded-4 p-md-4 p-3 mb-4
   └─ h2 + breadcrumb + 步驟條（如有需要）
2. 左右分欄         row.mb-3（如有需要）
   └─ 左：col-lg-3（摘要資訊）
   └─ 右：col-lg-9（主表單區域）
3. 表單區塊         bg-white rounded-4 p-3 mb-4
   └─ subtitle（區塊標題）
   └─ row > col-md-4（每個欄位）
4. 按鈕列           text-end / text-center
```

**表單欄位寬度**：
- 一般欄位：`col-md-4`
- 長欄位（地址/信箱）：`col-md-6` 或 `col-md-12`
- 短欄位（郵遞區號）：`col-md-2`

**必填標示**：`label.form-label.mb-1.label-required`

---

## 模式 C：詳情頁（含步驟條）

**代表頁面**：（請填入你專案的詳情頁檔名，如 `user-detail.html`）

**結構順序**：

```
1. 頁面標題區       bg-white rounded-4 p-md-4 p-3 mb-4
   └─ h2 + breadcrumb
   └─ 步驟條（row > col-md > .step）
2. 左右分欄         row.mb-3
   └─ 左：col-lg-8（主內容）
   └─ 右：col-lg-4（摘要）
3. 底部按鈕列
```

**步驟條狀態 class**：
- 未完成：`.step`
- 進行中：`.step.active`
- 已完成：`.step.completed`

---

## 模式 D：首頁/儀表板

**代表頁面**：（請填入你專案的首頁檔名，如 `index.html`）

**結構順序**：

```
1. nav              {% include "macros/nav.html" %}
2. 歡迎區           row > col-md-9（歡迎橫幅）+ col-md-3（快速連結）
3. 統計/功能區      row > col-md-3（分類）+ col-md-9（主要內容）
```

---

## 模式 E：登入頁

**代表頁面**：（請填入你專案的登入頁檔名，如 `login.html`）

特殊結構，不含 nav/breadcrumb，使用全螢幕背景。

---

## 共用模板（macros/）

> ⚠️ 請依你的專案調整模板路徑。

| 模板               | 路徑                       | 說明                     |
| ------------------ | -------------------------- | ------------------------ |
| 導航列             | `macros/nav.html`          | 所有內頁必須 include     |
| 麵包屑             | `macros/breadcrumb.html`   | 所有內頁標題區必須 include |
| 頁尾               | `macros/footer.html`       | 視需要 include           |
| 分頁               | `macros/pagination.html`   | 列表頁必須 include       |
