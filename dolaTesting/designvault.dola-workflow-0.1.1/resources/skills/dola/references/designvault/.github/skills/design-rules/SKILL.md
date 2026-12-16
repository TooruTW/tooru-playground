---
name: design-rules
description: 設計系統規則集中管理與檢查——提供硬規則、軟規則、自由空間的完整指引，幫助設計師在規律與創意間找到平衡。
license: MIT
compatibility: 適用於所有設計項目
caller: la-design
metadata:
  author: design-team
  version: "1.0"
  generatedBy: openspec
---

# design-rules

## 何時用

- 設計前或設計中查 spacing、radius、typography、color 等規則
- PR 前用 checklist 自查，或在需要突破軟規則時走例外流程

## 輸入契約

- `query`: `string`，required；要查的規則主題或設計值
- `category`: `hard | soft | free`，optional；未提供時搜尋全部

## 輸出契約

- 格式：Markdown；必要欄位：`category`、`rules`、`source`
- 有違規或例外需求時必須包含：`problem`、`next_step`

## 執行步驟

1. 依 `query` 與 `category` 決定要讀 `rules-hard`、`rules-soft` 或 `free-zone`
2. 回傳對應規則、來源檔與可直接採取的做法
3. 若是自查情境，導向 `checklist/design-review.md`
4. 若需突破軟規則，導向 `docs/exceptions.md` 與 `templates/exception-request.md`
5. 若使用者要程式實作範例，改交由 `ux-patterns`

## 驗收條件

- 0/1：是否明確標示規則類別與來源檔
- 0/1：是否區分 hard、soft、free 的處理方式
- 0/1：違規或例外情境是否提供下一步

## 錯誤規則

- 禁止只回傳不符合規範；必須指出缺的是哪個規則、來源檔在哪裡，以及該自查、申請例外或改找實作範例

## 詳細說明

- 完整角色、場景、FAQ、貢獻方式見 `SKILL-DETAIL.md`；規則主文、檢查清單、範本與例子在 `docs/`、`checklist/`、`templates/`、`examples/`
