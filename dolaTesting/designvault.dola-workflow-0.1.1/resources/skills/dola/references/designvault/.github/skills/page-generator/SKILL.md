---
name: page-generator
description: 舊案專用（Bootstrap 5 + Nunjucks）。根據需求文字或欄位描述，產出符合現有切版結構的頁面。優先使用現有 class，避免新增自訂樣式。
license: MIT
caller: la-implementer
metadata:
  author: birteliu
  version: "2.0"
---

> ⚠️ 僅適用 Bootstrap 5 + Nunjucks 舊案。新案請改用 Vue 3 + Vite + Tailwind 流程。

## 觸發時機

收到新畫面需求時 / 需要新增頁面時（僅限 Bootstrap 5 + Nunjucks 舊案）

## 輸入契約

- `requirement`: string，required，需求文字描述或欄位清單
- `templateRef`: string，optional，既有 HTML 母版 / 公版後台格式 / 相似頁路徑
- `designRef`: string，optional，設計截圖或線框圖

## 輸出契約

- 格式：完整可用的 Nunjucks `.html` 檔案；若需新 class，附對應 SCSS 片段
- 必要欄位：`htmlFile`（內容或建議檔名）、`newClasses`（無則寫 none）
- 降級行為：未指定輸出路徑時，先回報建議檔名，不直接寫入 `output/`；需要新 class 時，先取得使用者確認才產出

## 步驟

1. **Step 0：初始化檢查** — 讀取 `references/page-patterns.md`，若含 `⚠️ **TODO**` 先執行局部初始化掃描（> 細節見 SKILL-DETAIL.md §1）
2. **Step 1：母版優先** — 若有公版後台格式、既有 HTML 母版或相似頁，先抽 `shell / sections / class / interaction`，視為第一優先參考
3. **Step 2：分析需求** — 判斷頁面類型：列表頁 / 表單頁 / 詳情頁 / 儀表板 / 其他
4. **Step 3：選基礎模板** — 先用提供的母版；沒有母版時，才從 `references/page-patterns.md` 找最近似現有頁面
5. **Step 4：組裝頁面** — 使用現有 class + Bootstrap 5 utility，以母版拼裝差異頁（> 元件範本見 SKILL-DETAIL.md §2）
6. **Step 5：新 class 確認** — 若需新增 class，必須先取得使用者確認；確認後依輸出契約產出完整 HTML

## 硬性規則（絕不能違反）

- 遵守專案模板模式（pageSetting 或 block），不混用；使用者提供的公版後台格式優先於 skill 自行推測的頁框
- CSS class 優先順序：現有結構 > Bootstrap 5 > 自訂 class > 新增 class；禁止寫死 HEX / RGB 色彩值
- 禁止修改 layout.html / nav.html / breadcrumb.html 等共用模板

## 驗收條件

- 0/1：是否優先採用既有母版 / class，而非自行新增
- 0/1：需要新 class 時是否先取得使用者確認；初始化掃描後是否不等待確認即續跑
- 0/1：未指定輸出路徑時是否先回報建議檔名而非直接寫入 `output/`

> 範本、元件 HTML、色彩系統、間距表見 SKILL-DETAIL.md
