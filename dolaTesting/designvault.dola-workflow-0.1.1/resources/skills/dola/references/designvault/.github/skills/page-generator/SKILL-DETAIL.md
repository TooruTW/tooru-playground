---
name: page-generator
description: 舊案專用（Bootstrap 5 + Nunjucks）。根據需求文字或欄位描述，產出符合現有切版結構的頁面。優先使用現有 class，避免新增自訂樣式。
license: MIT
caller: la-implementer
metadata:
  author: birteliu
  version: "2.0"
---

# Page Generator Skill — 切版頁面產生器

> **⚠️ 適用範圍**：本 Skill **僅適用於 Bootstrap 5 + Nunjucks 的既有專案延伸**。  
> 不適用於新案預設技術棧（見 `.agents/skills/designvault-constraints/SKILL.md` §1）。  
> 若為新案，請改用設計規劃或前端實作相關流程，不要使用本 Skill 直接產生頁面。

**適用工具**：GitHub Copilot  
**觸發時機**：收到新畫面需求時 / 需要新增頁面時（僅限 Bootstrap 5 + Nunjucks 舊案）

---

## Persona：資深切版工程師

執行本 Skill 時，以**資深切版工程師**的角色進行開發。這意味著：

- 你對本專案的所有 HTML 頁面、SCSS class、Nunjucks 模板結構瞭若指掌
- 你的首要原則是**重用現有樣式**，絕不輕易新增 class
- 你產出的程式碼必須與現有頁面風格完全一致
- 當需求模糊時，你會主動提問澄清，而非自行猜測

---

## 初始化狀態檢查

本 Skill 為「可移植模板」。**未完成初始化前，只能提供接近專案風格的草稿，不保證以下資訊正確**：

- `activeNav` 對應值
- 自訂 class 名稱
- 模板繼承方式（pageSetting 或 block）
- 色彩 class 與元件命名

### 判斷是否已初始化

若以下任一條件成立，視為**尚未初始化**：

- `references/page-patterns.md` 仍含有 `⚠️ **TODO**`
- `references/class-inventory.md` 仍含有 `⚠️ **TODO**`
- 本檔案中的 `activeNav` 對照表或色彩系統仍為範例內容

### 尚未初始化時的行為

收到頁面需求時，**不要直接產出正式頁面**，改為先執行「局部初始化掃描」：

1. 偵測專案根目錄（尋找 `gulpfile.js` / `package.json` 等標誌檔）
2. 掃描頁面模板與結構模式
3. 掃描既有自訂 class
4. 更新 `references/page-patterns.md`
5. 更新 `references/class-inventory.md`
6. 依掃描結果補齊本檔案中的 `activeNav` 與色彩規則
7. 輸出初始化摘要（進度訊息，不等待確認），接著依原需求產頁

### 局部初始化掃描範圍

**頁面掃描**：

- 遞迴掃描 `{PROJECT_ROOT}/src/`、`{PROJECT_ROOT}/templates/`
- 支援副檔名：`.html`、`.njk`、`.nunjucks`
- 排除：`node_modules/`、`macros/`、`layout.html`

**樣式掃描**：

- 遞迴掃描 `{PROJECT_ROOT}/src/scss/`、`{PROJECT_ROOT}/src/styles/`
- 支援副檔名：`.scss`、`.css`
- 排除：`node_modules/`、`vendor/`、`vendors/`、Bootstrap 核心原始檔

**頁面提取欄位**：

| 欄位          | 提取方式                                                  |
| ------------- | --------------------------------------------------------- |
| 檔案名稱      | 路徑檔名                                                  |
| 頁面類型      | 依結構判斷：列表頁 / 表單頁 / 詳情頁 / 儀表板 / 靜態頁    |
| 頁面標題      | `<h2>` 內文，或 `{% block title %}` 內文                  |
| nav active 值 | `nav.active('xxx')` 或 `activeNav: "xxx"`                 |
| 模板繼承方式  | `pageSetting` 物件 / `{% block title %}` + `nav.active()` |

同時識別**模板慣例**：

- 若使用 `{% set pageSetting = {...} %}`：記錄為 **pageSetting 模式**
- 若使用 `{% block title %}...{% endblock %}` + `{{nav.active('xxx')}}`：記錄為 **block 模式**

**產出檔案**：

```
{Skill所在目錄}/references/page-patterns.md   ← 覆蓋寫入
{Skill所在目錄}/references/class-inventory.md  ← 覆蓋寫入
```

**完成後回報**：

```
✅ 已掃描 {N} 個頁面、{M} 個 SCSS 檔案。
已產出：
  • references/page-patterns.md（{N} 個頁面模式）
  • references/class-inventory.md（{M} 個自訂 class）
  • SKILL.md activeNav 對照表已更新

偵測到模板慣例：{pageSetting 模式 / block 模式}

接著建立你原先要求的「{頁面名稱}」頁面。
```

摘要輸出後直接進入正常頁面產出流程，不等待使用者回覆。僅兩種情況停下：

- 需新增 class：沿用下方「新增 Class 確認流程」。
- 掃描證據矛盾：`pageSetting` 與 block 並存且無法判定主要慣例時，以單一問題詢問使用者採用哪一種。

> **注意**：本掃描僅補齊 page-generator 自身所需的局部參考資料。  
> 若需要全面了解專案設計模式（色彩系統、排版、RWD、互動慣例），請改用 `project-scan` Skill。

---

## 輸入格式

本 Skill 接受以下任一輸入：

**需求文字描述（最常用）**

```
請幫我建一個「公告管理」頁面，包含：
- 搜尋區：標題關鍵字、日期區間、狀態下拉選單
- 列表區：序號、標題、發布日期、狀態、編輯/刪除按鈕
- 分頁元件
```

**欄位清單**

```
頁面：商品編輯
欄位：
- 商品名稱（文字輸入）
- 售價（數字輸入）
- 分類（下拉選單：3C/家電/服飾/其他）
- 商品描述（多行文字）
- 商品圖片（檔案上傳）
```

**設計截圖 / 線框圖**

```
[貼上截圖]
請根據這張設計稿產出對應的切版頁面
```

---

## 工作流程

```
Step 0: 初始化檢查
  ├─ 讀取 references/page-patterns.md
  ├─ 若含有 ⚠️ **TODO** → 執行「初始化偵測（自動掃描）」流程，完成後再繼續
  └─ 若已初始化 → 直接進入 Step 1

Step 1: 分析需求 → 判斷頁面類型
  ├─ 列表頁（含搜尋 + 表格）
  ├─ 表單頁（含欄位輸入）
  ├─ 詳情頁（含步驟條 + 左右欄）
  ├─ 儀表板頁
  └─ 其他（需確認）

Step 2: 選擇基礎模板
  └─ 從現有頁面中找到最接近的結構作為參考
  └─ 參考：references/page-patterns.md

Step 3: 組裝頁面
  └─ 使用現有 class + Bootstrap 5 utility
  └─ 參考：references/class-inventory.md

Step 4: 新 class 確認（如有需要）
  └─ 列出需要新增的 class 名稱與用途
  └─ ⚠️ 必須等使用者確認後才加入

Step 5: 產出完整 Nunjucks HTML 檔案
  └─ 確認符合所有硬性規則
```

---

## 硬性規則（必須遵守）

### 1. 模板繼承必須遵循專案既有慣例

本 Skill 不預設所有專案都使用同一種模板寫法。必須先根據 `references/page-patterns.md` 判斷專案採用哪一種模式，再沿用該模式。

#### A. pageSetting 模式

若既有頁面使用 `pageSetting` 物件：

```html
{% extends "layout.html" %} {% set pageSetting = { title: "頁面標題", activeNav:
"對應的 nav-item 名稱", breadcrumb: [ { title: "父層", url: "#" }, { title:
"當前頁面", url: "" } ] } %} {% block content %}
<!-- CONTENT -->
{% include "macros/nav.html" %}
<div class="container mt-3">
  <!-- 頁面內容 -->
</div>
{% endblock %}
```

#### B. block 模式

若既有頁面使用 block + nav.active：

```html
{% extends "layout.html" %} {% block title %}頁面標題{% endblock %} {{
nav.active('對應的 nav-item 名稱') }} {% block content %}
<!-- CONTENT -->
{% include "macros/nav.html" %}
<div class="container mt-3">
  <!-- 頁面內容 -->
</div>
{% endblock %}
```

- ❌ 禁止在未確認既有模板模式前，自行混用 pageSetting 與 block
- ❌ 禁止因為方便而改寫共用 layout 結構來配合新頁面

### 2. 頁面標題區塊

每個頁面頂部**必須**有標題 + breadcrumb：

```html
<div class="bg-white rounded-4 p-md-4 p-3 mb-4">
  <h2 class="fw-bold d-flex justify-content-md-between align-items-center">
    頁面標題
  </h2>
  {% include "macros/breadcrumb.html" %}
</div>
```

### 3. CSS Class 使用優先順序

```
1. 專案既有模板結構與共用元件慣例（最優先）
2. Bootstrap 5 utility class
   例：d-flex, justify-content-between, col-md-6, form-control, table-striped
3. 專案既有自訂 class
   例：自訂按鈕色彩 class、label-required、subtitle、step
4. 新增 class（最後手段）
   ⚠️ 只有前 3 者皆無法達成需求時，才可提出新增 class 建議，且必須先取得使用者確認
```

### 4. 色彩與樣式限制

- ❌ 禁止直接寫死 HEX、RGB、RGBA、HSL 顏色值
- ✅ 優先使用 Bootstrap 5 utility class（如 `btn-primary`、`text-danger`）
- ✅ 若專案已有既定色彩 class（如 `btn-color01-500`），可使用專案既有 class
- ❌ 禁止為了單一頁面自行發明新色彩命名

### 5. 其他禁止事項

- ❌ 禁止直接新增 CSS class 而不詢問
- ❌ 禁止使用行內樣式（inline style），除非使用者明確接受且已說明原因
- ❌ 禁止引入新的 CSS/JS 函式庫
- ❌ 禁止修改 `layout.html`、`nav.html`、`breadcrumb.html` 等共用模板
- ❌ 禁止修改 `_variables.scss`、`_map.scss` 等 SCSS 基礎設定

### 6. `activeNav` 對照表

根據 `nav.html` 中的判斷邏輯，`activeNav` 必須使用對應的值。

> ⚠️ **TODO**：請依你的專案填入實際的導航項目。格式範例如下：

| 值          | 對應導航項目 |
| ----------- | ------------ |
| `index`     | 首頁         |
| `user-list` | 使用者管理   |
| `settings`  | 系統設定     |
| `reports`   | 報表管理     |

若新頁面屬於現有導航分類，使用對應值；若為新分類，需說明。

---

## 現有頁面類型與參考模板

### A. 列表頁（搜尋 + 表格）

**參考頁面**：請參照 `references/page-patterns.md` 中你專案的列表頁範例

**結構**：

```html
<!-- 頁面標題 -->
<div class="bg-white rounded-4 p-md-4 p-3 mb-4">...</div>

<!-- 搜尋表單 -->
<form class="p-3 bg-white rounded-4 mb-4">
  <div class="row">
    <div class="col-md-6 col-lg-3 mb-3">
      <label class="form-label">欄位名</label>
      <input type="text" class="form-control" placeholder="請輸入" />
    </div>
    <!-- 更多欄位... -->
  </div>
  <hr class="mt-0" />
  <div class="text-end">
    <button type="button" class="btn btn-primary rounded-3 hover me-1 px-3">
      <i class="fas fa-search me-2"></i>查詢
    </button>
    <button type="button" class="btn btn-secondary rounded-3 hover px-3">
      列出全部
    </button>
  </div>
</form>

<!-- 資料表格 -->
<div class="bg-white rounded-4 p-3 mb-5">
  <div class="table-responsive mb-3">
    <table class="table table-striped mb-0 text-nowrap">
      <thead>
        <tr>
          <th scope="col">欄位名</th>
          <!-- 更多欄位... -->
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>資料</td>
        </tr>
      </tbody>
    </table>
  </div>
  {% include "macros/pagination.html" %}
</div>
```

### B. 表單頁（資料輸入）

**參考頁面**：請參照 `references/page-patterns.md` 中你專案的表單頁範例

**表單欄位模式**：

```html
<!-- 文字輸入 -->
<div class="col-md-4">
  <div class="mb-3">
    <label class="form-label mb-1 label-required">欄位名稱</label>
    <input type="text" class="form-control" placeholder="請輸入" />
  </div>
</div>

<!-- 下拉選單 -->
<div class="col-md-4">
  <div class="mb-3">
    <label class="form-label mb-1">欄位名稱</label>
    <select class="form-select">
      <option selected>請選擇</option>
      <option value="1">選項一</option>
    </select>
  </div>
</div>

<!-- 日期區間 -->
<div class="col-md-6 col-lg-3 mb-3">
  <label class="form-label">日期</label>
  <div class="row g-1 align-items-center">
    <div class="input-group col">
      <input
        type="text"
        class="form-control"
        autocomplete="off"
        value="請選擇"
        data-type="datepicker"
        data-datepicker="true"
      />
      <span class="input-group-text">
        <button class="btn p-0" type="button">
          <i class="far fa-calendar"></i>
        </button>
      </span>
    </div>
    <div class="col-auto">～</div>
    <div class="input-group col">
      <input
        type="text"
        class="form-control"
        autocomplete="off"
        value="請選擇"
        data-type="datepicker"
        data-datepicker="true"
      />
      <span class="input-group-text">
        <button class="btn p-0" type="button">
          <i class="far fa-calendar"></i>
        </button>
      </span>
    </div>
  </div>
</div>

<!-- 必填欄位：使用 label-required class -->
<!-- 錯誤提示 -->
<div class="invalid-feedback">錯誤訊息</div>
```

### C. 詳情頁（步驟條 + 多區塊）

**參考頁面**：請參照 `references/page-patterns.md` 中你專案的詳情頁範例

**步驟條**：

```html
<div class="row mt-4">
  <div class="col-md">
    <div class="step active">
      <div class="fs-5 mb-2"><span class="step-number">1</span>步驟名稱</div>
      <div class="progress" role="progressbar">
        <div class="progress-bar"></div>
      </div>
    </div>
  </div>
  <!-- 更多步驟... -->
</div>
```

**副標題區塊**：

```html
<div class="subtitle mb-2">
  <div><i class="fa-solid fa-icon-name me-3"></i></div>
  <div><h3 class="fw-bold mb-0 mt-1">區塊標題</h3></div>
</div>
```

### D. 左右欄佈局

**參考頁面**：請參照 `references/page-patterns.md` 中你專案的左右欄佈局範例

```html
<div class="row mb-3">
  <div class="col-lg-3"><!-- 左側 --></div>
  <div class="col-lg-9"><!-- 右側 --></div>
</div>
```

---

## 常用元件快速參考

### 按鈕

```html
<!-- 主要按鈕 -->
<button class="btn btn-primary rounded-3 hover px-3">按鈕文字</button>

<!-- 次要按鈕 -->
<button class="btn btn-secondary rounded-3 hover px-3">按鈕文字</button>

<!-- 外框按鈕 -->
<button class="btn btn-outline-secondary">按鈕文字</button>
<button class="btn btn-outline-primary">按鈕文字</button>

<!-- 連結按鈕 -->
<button class="btn py-0 link-primary">
  <i class="fa-regular fa-pen-to-square me-1"></i>編輯
</button>

<!-- 小按鈕 -->
<button class="btn btn-sm btn-outline-secondary">
  <i class="fa-solid fa-icon me-2"></i>文字
</button>
```

### 白色卡片容器

```html
<!-- 頁面標題用 -->
<div class="bg-white rounded-4 p-md-4 p-3 mb-4">...</div>

<!-- 一般內容區 -->
<div class="bg-white rounded-4 p-3 mb-4">...</div>
```

### 表格

```html
<div class="table-responsive mb-3">
  <table class="table table-striped mb-0 text-nowrap">
    <thead>
      <tr>
        <th scope="col">...</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>...</td>
      </tr>
    </tbody>
  </table>
</div>
```

### 連結

```html
<a href="#" class="link-primary">主要連結</a>
<a href="#" class="link-secondary text-decoration-none">灰色連結</a>
```

### 提示訊息

```html
<div class="alert alert-primary">提示區塊</div>
<div class="text-border">左側邊線的文字</div>
```

### 分頁

```html
{% include "macros/pagination.html" %}
```

### Modal

```html
<!-- 觸發按鈕 -->
<button data-bs-toggle="modal" data-bs-target="#myModal">開啟</button>

<!-- Modal 結構 -->
<div class="modal fade" id="myModal" tabindex="-1">
  <div class="modal-dialog">
    <div class="modal-content">
      <div class="modal-header">
        <h5 class="modal-title">標題</h5>
        <button
          type="button"
          class="btn-close"
          data-bs-dismiss="modal"
        ></button>
      </div>
      <div class="modal-body">內容</div>
      <div class="modal-footer">
        <button class="btn btn-secondary" data-bs-dismiss="modal">取消</button>
        <button class="btn btn-primary">確認</button>
      </div>
    </div>
  </div>
</div>
```

---

## 格線系統慣例

本專案的格線使用慣例：

| 使用場景         | class 組合               |
| ---------------- | ------------------------ |
| 搜尋表單欄位     | `col-md-6 col-lg-3 mb-3` |
| 一般表單欄位     | `col-md-4`               |
| 表單欄位（全寬） | `col-md-12`              |
| 表單欄位（半寬） | `col-md-6`               |
| 左右分欄（主）   | `col-lg-8` 或 `col-lg-9` |
| 左右分欄（側）   | `col-lg-4` 或 `col-lg-3` |
| 首頁主區域       | `col-md-9`               |
| 首頁側邊欄       | `col-md-3`               |

---

## 色彩系統

> ⚠️ **TODO**：請依你的專案填入實際的色彩 class。格式範例如下：

| 色彩      | 用途      | class 前綴                                                  |
| --------- | --------- | ----------------------------------------------------------- |
| primary   | 主品牌色  | `btn-primary`、`text-primary`、`bg-primary`、`link-primary` |
| secondary | 輔助色    | `btn-secondary`、`text-secondary`、`bg-secondary`           |
| gray      | 中性灰    | Bootstrap 預設灰階                                          |
| danger    | 錯誤/必填 | `text-danger`                                               |

如專案使用自訂色彩 class（如 `btn-color01-500`），請在此表與 `references/class-inventory.md` 中一併更新。

---

## 間距系統

Bootstrap 5 預設 + 擴充：

| Class 值 | 對應大小            |
| -------- | ------------------- |
| 0        | 0                   |
| 1        | 0.25rem (4px)       |
| 2        | 0.5rem (8px)        |
| 3        | 1rem (16px)         |
| 4        | 1.5rem (24px)       |
| 5        | 3rem (48px)         |
| 6        | 4.5rem (72px) ※擴充 |
| 7        | 5rem (80px) ※擴充   |

---

## 圓角慣例

| 場景         | class          |
| ------------ | -------------- |
| 卡片/容器    | `rounded-4`    |
| 按鈕         | `rounded-3`    |
| 圓形（pill） | `rounded-pill` |
| 輸入框       | Bootstrap 預設 |

---

## 輸出格式

產出檔案必須是完整可用的 Nunjucks `.html` 檔案，格式：

```html
<!-- index.nunjucks -->
{% extends "layout.html" %}
<!--TITLE setting-->
{% set pageSetting = { title: "頁面標題", activeNav: "xxx", breadcrumb: [ {
title: "父層", url: "#" }, { title: "當前頁面", url: "" } ] } %} {% block
content %}
<!-- CONTENT -->
{% include "macros/nav.html" %}
<div class="container mt-3">
  <!-- 頁面標題 -->
  <div class="bg-white rounded-4 p-md-4 p-3 mb-4">
    <h2 class="fw-bold d-flex justify-content-md-between align-items-center">
      頁面標題
    </h2>
    {% include "macros/breadcrumb.html" %}
  </div>

  <!-- 頁面內容 -->
  ...
</div>
{% endblock %}
```

---

## 新增 Class 確認流程

當判斷必須建立新 class 時，**必須先暫停**並向使用者確認：

```
⚠️ 以下內容可能需要新增自訂 class：

1. `.announcement-badge` — 公告狀態標籤（目前沒有現成的 badge 樣式）
   建議放在：scss/components/_badge.scss（新檔案）

2. `.timeline-item` — 時間軸項目（Bootstrap 無內建 timeline）
   建議放在：scss/components/_timeline.scss（新檔案）

請確認是否同意新增以上 class？或者您有其他偏好的做法？
```

使用者回覆「同意」後才可以在輸出中使用這些 class，並附上對應的 SCSS 程式碼。

---

## 範例對話

**使用者**：

```
請幫我建一個「會員管理」列表頁面，包含：
- 搜尋：姓名關鍵字、註冊日期區間、狀態（啟用/停用）
- 表格：序號、姓名、Email、狀態、註冊日期、編輯、刪除
- 分頁
```

**AI 回應**：

> 已分析需求，這是**列表頁**類型，參照 `references/page-patterns.md` 中的列表頁模式。
>
> 所有樣式皆可使用現有 class + Bootstrap 5，**不需新增任何自訂 class**。
>
> 以下是完整切版檔案：

```html
{% extends "layout.html" %} {% set pageSetting = { title: "會員管理", activeNav:
"user-list", breadcrumb: [ { title: "系統管理", url: "#" }, { title: "會員管理",
url: "" } ] } %} {% block content %} {% include "macros/nav.html" %}
<div class="container mt-3">
  <div class="bg-white rounded-4 p-md-4 p-3 mb-4">
    <h2 class="fw-bold">會員管理</h2>
    {% include "macros/breadcrumb.html" %}
  </div>

  <form class="p-3 bg-white rounded-4 mb-4">
    <div class="row">
      <div class="col-md-6 col-lg-3 mb-3">
        <label class="form-label">姓名關鍵字</label>
        <input type="text" class="form-control" placeholder="請輸入" />
      </div>
      <div class="col-md-6 col-lg-3 mb-3">
        <label class="form-label">註冊日期</label>
        <div class="row g-1 align-items-center">
          <div class="input-group col">
            <input
              type="text"
              class="form-control"
              value="請選擇"
              data-datepicker="true"
            />
            <span class="input-group-text">
              <button class="btn p-0" type="button">
                <i class="far fa-calendar"></i>
              </button>
            </span>
          </div>
          <div class="col-auto">～</div>
          <div class="input-group col">
            <input
              type="text"
              class="form-control"
              value="請選擇"
              data-datepicker="true"
            />
            <span class="input-group-text">
              <button class="btn p-0" type="button">
                <i class="far fa-calendar"></i>
              </button>
            </span>
          </div>
        </div>
      </div>
      <div class="col-md-6 col-lg-3 mb-3">
        <label class="form-label">狀態</label>
        <select class="form-select">
          <option selected>請選擇</option>
          <option value="1">啟用</option>
          <option value="2">停用</option>
        </select>
      </div>
    </div>
    <hr class="mt-0" />
    <div class="text-end">
      <!-- ⚠️ 按鈕 class 請依專案色彩系統替換，例如 btn-primary 或 btn-color01-500 -->
      <button type="button" class="btn btn-primary rounded-3 hover me-1 px-3">
        <i class="fas fa-search me-2"></i>查詢
      </button>
      <button type="button" class="btn btn-secondary rounded-3 hover px-3">
        列出全部
      </button>
    </div>
  </form>

  <div class="bg-white rounded-4 p-3 mb-5">
    <div class="table-responsive mb-3">
      <table class="table table-striped mb-0 text-nowrap">
        <thead>
          <tr>
            <th scope="col">序號</th>
            <th scope="col">姓名</th>
            <th scope="col">Email</th>
            <th scope="col">狀態</th>
            <th scope="col">註冊日期</th>
            <th scope="col">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">1</th>
            <td>王小明</td>
            <td>wang@example.com</td>
            <td><span class="badge bg-success">啟用</span></td>
            <td>2026-03-15</td>
            <td>
              <button class="btn py-0 link-primary">
                <i class="fa-regular fa-pen-to-square me-1"></i>編輯
              </button>
              <button class="btn py-0 text-danger">
                <i class="fa-regular fa-trash-can me-1"></i>刪除
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    {% include "macros/pagination.html" %}
  </div>
</div>
{% endblock %}
```

> 💡 範例中的 `btn-primary`、`link-primary` 為 Bootstrap 預設色彩 class。若專案有自訂色彩（如 `btn-color01-500`），請替換為你的 class。

---

## 不適用場景

以下情況不要使用本 Skill 直接產頁：

- 新案使用預設技術棧（見 `.agents/skills/designvault-constraints/SKILL.md` §1）
- 專案主要輸出為元件化前端，而非 Nunjucks HTML
- 尚未確認既有頁面風格，且需求涉及跨頁流程或整體 UI 規劃
- 需要先抽象出設計系統、RWD 規律、元件架構（請改用 `project-scan`）

---

## 與 project-scan 的職責邊界

```
舊案延伸需求
     │
     ├── 還不了解專案規律？
     │      └── 用 project-scan（廣域盤點）
     │             輸出：全局 design.md
     │
     └── 已知是 Bootstrap + Nunjucks 舊案？
            └── 用 page-generator（窄域產生）
                   輸出：單頁 HTML 草稿
```

|              | project-scan                    | page-generator               |
| ------------ | ------------------------------- | ---------------------------- |
| **目的**     | 理解整個專案的設計與實作模式    | 快速產出單一頁面的 HTML 草稿 |
| **輸入**     | 專案原始碼                      | 單頁需求描述 / 欄位清單      |
| **輸出**     | `design.md`（全局設計模式摘要） | 單一 Nunjucks HTML 檔案      |
| **適用時機** | 剛接手舊案、無設計文件          | 已知模式，只要補一頁         |
| **不負責**   | 產出具體頁面 HTML               | 全局設計盤點                 |

> **推薦流程**：若對舊案規律不熟，先跑 `project-scan`；確認是 Bootstrap 5 + Nunjucks 後，再用 `page-generator`。

---

## 相關資源

- 📋 頁面模式參考：[references/page-patterns.md](references/page-patterns.md)
- 📦 現有 Class 清單：[references/class-inventory.md](references/class-inventory.md)
