# openspec-backfill — 詳細契約

**Version:** 1.1
**Last Updated:** 2026-08-17

## 兩種模式的差異

`openspec-backfill` 處理兩種不同形狀的「缺規格」問題，共用同一套紀律（標示回填性質、區分事實與推論），但輸出的 OpenSpec artifact 形狀不同：

| | `mode: change` | `mode: baseline` |
| --- | --- | --- |
| 適用情境 | 有明確的單一變更（PR、commit、diff），只是沒先走 `/opsx:propose` | 程式碼長期演進累積，找不到單一變更事件可歸因（例如歷史 spec 曾被清空、或程式碼從一開始就沒進過 OpenSpec 流程） |
| 依據 | `evidence`：PR、commit、diff、artifact、截圖、文件 | `code_paths`：現有程式碼本身 |
| 輸出形狀 | `openspec/changes/<id>/`（proposal/design/tasks） | `openspec/specs/<capability>/spec.md`（baseline，無對應的 change 資料夾） |
| 風險 | 把推測寫成既定決策 | 把程式碼的偶然行為誤寫成刻意設計（aspirational 反向：把巧合寫成規格） |

兩者都不得假裝走過事前提案流程；`mode: baseline` 額外不得假裝有一個具體變更事件存在。

## `mode: change` 輸出骨架

- `proposal.md`：問題、目標、非目標、取捨
- `design.md`：設計或架構決策；不需要則標示 n/a
- `tasks.md`：已完成 / 未完成 / 後續建議
- `archive_note`：為什麼這次是 backfill，而非事前提案

## `mode: baseline` 執行細節

1. **逐 capability 讀程式碼**：依 `capability_scope` 分組（建議依橫切能力分組，例如路由授權、表單契約、API 錯誤處理、列表狀態持久化，而非逐頁面），對應到 `code_paths` 指定的實際檔案。
2. **只依實際行為寫 spec**：不補入程式碼未實作的期望行為（aspirational behavior）。每條 spec 條文使用 `SHALL`／`MUST`，並附至少一個可觀察情境（`#### Scenario:`）。
3. **附證據路徑**：每條 spec 條文標註來源檔案路徑，供後續審查者或 AI 追溯。
4. **標記含糊行為**：程式碼行為看不出是否為刻意設計時，寫入 `coverage_gaps`，不擅自替使用者下結論。
5. **排除不採用來源**：`known_gaps` 列出的孤立分支、已清空的舊 spec 殘留等，明確排除，避免與現況不一致的內容混入。
6. **標示為草稿**：產出的 `spec.md` 寫在審查位置（例如對話輸出或暫存目錄），不直接落地為正式 `openspec/specs/` baseline；落地需經使用者審查，通常經由後續的 `/opsx:propose` 或等價流程正式收斂。

### `mode: baseline` 輸出骨架範例

```markdown
# <capability> baseline（從程式碼回推，非事前提案）

來源：<code_paths 中對應的檔案清單>
回推日期：<YYYY-MM-DD>

## Requirement: <行為描述>

系統 SHALL <可觀察行為>。

#### Scenario: <情境名稱>

- **GIVEN** <前置狀態>
- **WHEN** <觸發動作>
- **THEN** <可觀察結果>

證據：`<file path>:<line or range>`

## Coverage Gaps

- <行為描述>：看不出是否為刻意設計，需人工確認。
```

## 驗收條件（展開）

`mode: change`：

- 0/1：是否清楚標示 backfill 性質
- 0/1：是否區分已完成事實與事後推論
- 0/1：是否保留取捨與非目標
- 0/1：是否產出可供 archive 的文件骨架

`mode: baseline`：

- 0/1：是否清楚標示為程式碼回推、非事前提案，且非假裝存在單一變更事件
- 0/1：每條 spec 條文是否附程式碼證據路徑
- 0/1：是否把無法判斷意圖的行為列入 `coverage_gaps` 而非自行假設
- 0/1：是否排除已知不採用來源，未與孤立分支或已清空的舊 spec 混淆
- 0/1：產出是否明確標示為草稿，未直接落地正式 `openspec/specs/`
