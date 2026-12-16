---
name: demo-html-admin-reference
description: 已併入 admin-html-generator-kit 的舊 reference 說明，供既有流程遷移與對照使用。
license: MIT
caller: demo-html-generator
metadata:
  author: GitHub Copilot
  version: "1.0"
---

# Demo HTML Admin Reference

> Deprecated: 本文件保留給既有流程遷移與維護對照使用。新流程應以 `admin-html-generator-kit` 為唯一 canonical source；原先分散在 `component-list-SA` 與本 reference 的規則，已收斂進同一個 kit。

這個 skill 只服務 `demo-html-generator` 的後台管理型 demo 情境。

它的原始用途是：在標案前期、提案展示、概念驗證需要產出後台管理介面時，先套用一份固定的公版後台語言，再依需求組裝頁面。現在這套 contract 已由 `admin-html-generator-kit` 接手；本文件不再是獨立 canonical source。它**不是**既有專案延伸母版，也**不是** `project-html-extender` 的替代品。

## 1. 預設 reference 位置

預設參考檔：

- `references/tender-admin-reference.html`

此檔為舊 reference 對照來源。當需要理解歷史 tender admin reference 節點設計時，可讀取此檔；新流程應優先讀取 `admin-html-generator-kit`：

- 使用者要求標案後台 demo
- 使用者描述管理介面、審核後台、資料維護、CRUD、管理儀表板
- 任務為 `demo-html`，且沒有指定既有專案母版

## 2. 與既有專案延伸的邊界

| 情境 | 應走路徑 | 參考來源 |
| --- | --- | --- |
| 標案前期 demo、提案頁、概念驗證後台 | `demo-html-generator` | `admin-html-generator-kit` 標準框架；本 skill 僅供對照 |
| 既有系統補頁、沿用同專案版型、依母版延伸 | `project-html-extender` | 專案內相似頁或母版 |

關鍵差異：

- 新流程的 `demo-html-generator` 參考的是 `admin-html-generator-kit` 的合併公版後台語言，不是某個既有專案的真實模板。
- `project-html-extender` 參考的是「既有系統母版與相似頁」，目標是差異最小化。
- 即使 tender admin reference 內含側欄、頁首、表格等結構，也不表示它屬於 project extension。

## 3. 節點抽取對照

若需對照歷史 reference，`references/tender-admin-reference.html` 至少可抽取以下節點：

| Node | 用途 | 抽取重點 |
| --- | --- | --- |
| Node 01 - 頁框結構 | 後台 shell | 側欄、頁首、內容區、卡片間距 |
| Node 02 / 02A | 字級與色彩 | 標題層級、主色、語意色、中性色 |
| Node 03 | 頁首與麵包屑 | 深綠頂部、功能名稱、使用者資訊 |
| Node 04 / 05 / 06 | 查詢與表單 | 篩選列、欄位群組、進階查詢開關 |
| Node 07 | 工具列與分頁 | 批次操作、狀態 tab、資料表格、分頁 |
| Node 08 | 頁籤區塊 | Tab 與內容卡的組合方式 |
| Node 09 | 區塊標題列 | 左側色條與區塊標題結構 |
| Node 10 | 狀態徽章 | success / warning / neutral / info |
| Node 11 | 分頁控制 | 頁碼、每頁筆數、總筆數文案 |
| Node 12 | 空狀態卡片 | 無資料時的卡片結構與文案語氣 |

## 4. 頁型最低組頁規則

當需求未提供更細節的區塊清單時，依下列最低骨架組頁：

- `list`：頁首 + 篩選列 + 工具列 + 表格 + 分頁
- `form`：頁首 + 表單網格 + 提示區 + 操作列
- `detail`：頁首 + 資訊卡 + 狀態區 + 操作列
- `dashboard`：頁首 + 統計卡 + 任務區或公告區

## 5. 禁止事項

- 不得把後台 demo 主版型做成 hero banner 或沉浸式 landing page
- 不得因為沒有專案母版，就改走 `project-html-extender`
- 不得把本 skill 的 reference 解讀為某個既有專案的實際共用模板
- 不得跳過 `admin-html-generator-kit` 標準框架，直接自由發明另一套後台語言

## 6. 允許覆蓋的情況

只有在使用者明確提供另一份核准的公版後台 reference 時，才可覆蓋 `references/tender-admin-reference.html`。若提供的是既有專案頁面或母版，則應改走 `project-html-extender`。
