---
name: usability-testing-detail
description: 任務式易用性測試的完整階段、模板、邊界與 AI 角色說明。
license: MIT
caller: la-design
metadata:
  author: Anonymous
  version: "1.0"
---

# usability-testing — 任務式易用性測試教練

## Interface

**Inputs:**

- `stage` (`string`, required): "plan" | "prepare" | "execute" | "analyze" | "report"
- `designUrl` (`string`, required): 要測試的 Figma 或 prototype 連結
- `testData` (`string` or `object`, optional): 測試紀錄或原始資料
- `participants` (`number`, optional): 參與者數量（recommend: 5-8）
- `taskScenarios` (`array[string]`, optional): 任務場景清單
- `outputPath` (`string`, optional): 報告輸出路徑，不指定則寫入 `output/usability-testing/YYYY-MM-DD-{stage}.md`

**Outputs:**

- `plan` (`string`): 測試計畫 Markdown
- `analysis` (`object`): {sus_score: number, nps_score: number, issues: array, priorities: array}
- `report` (`string`): PM / 老闆版修改建議報告
- `outputPath` (`string`): 報告寫出路徑，預設 `output/usability-testing/YYYY-MM-DD-{stage}.md`
- `recommendations` (`array`): 優先修改建議清單

**Preconditions:**

- 設計原型或 Figma 檔案可存取
- 測試需求清晰（任務或假設清單）
- `output/usability-testing/` 目錄可寫入（report 階段）

**何時用**：要規劃、執行、整理或報告一次小型易用性測試。

**怎麼用**：描述你目前所在階段，或直接貼上測試資料。

**輸出**：測試計畫、紀錄整理、問題排名、PM 版修改建議報告。

---

## 快速開始

請先選擇你目前的階段（可從任一階段切入，不需要從頭開始）：

```text
1. 規劃測試
2. 準備測試文件
3. 執行前確認
4. 整理現場紀錄
5. 分析結果
6. 產出修改建議報告
7. 啟發式評估補充檢查
```

如果你已經有資料，直接貼上以下任一內容也可以：

- 受訪者資料表
- 任務紀錄表（任務名稱、狀態、耗時、觀察）
- 測後訪談內容
- SUS / NPS 原始分數
- Excel 彙整表的欄位或截圖

---

## 工作流程

```text
規劃 ──→ 準備 ──→ 執行 ──→ 分析 ──→ 報告
 ↑                           ↑
 └──── 隨時可從中間切入 ──────┘
```

各階段詳細行為規則見 `phases/`：

| 階段 | 檔案 | AI 角色 | 輸出 |
| --- | --- | --- | --- |
| 0 入口判斷 | `phases/0-entry.md` | 路由器 | 判斷使用者所在階段 |
| 1 規劃測試 | `phases/1-plan.md` | 顧問 | 測試計畫表、人物誌摘要 |
| 2 準備文件 | `phases/2-prepare.md` | 撰稿員 | 任務腳本、同意書、清單 |
| 3 執行前確認 | `phases/3-preflight.md` | 品管員 | 測前確認清單 |
| 4 整理與分析 | `phases/4-analyze.md` | 分析師 | 問題清單、嚴重度、指標 |
| 5 產出報告 | `phases/5-report.md` | 報告撰寫人 | PM / 老闆版修改建議報告 |

---

## 可用模板

見 `templates/`：

| 模板 | 用途 |
| --- | --- |
| `persona-template.md` | 人物誌 |
| `test-plan-template.md` | 測試計畫表 |
| `consent-form-template.md` | 訪談同意書 |
| `task-script-template.md` | 測試任務操作腳本 |
| `task-log-template.md` | 現場操作紀錄表 |
| `post-test-interview-template.md` | 測後訪談 |
| `sus-template.md` | SUS 易用性量表 |
| `nps-template.md` | NPS 淨推薦值 |
| `heuristic-review-template.md` | 啟發式評估（十原則） |
| `decision-report-template.md` | PM / 老闆版修改建議報告 |

---

## 與其他 Skills 分工

| Skill | 關注點 | 何時用 |
| --- | --- | --- |
| `usability-testing` | 使用者測試、觀察、分析、報告 | 要跑使用者測試 |
| `defensive-design` | 設計稿靜態審查（五態、Nielsen） | 設計畫完後自我審查 |
| `a11y` | 無障礙合規（WCAG、台灣規範） | 實作完成後的無障礙驗證 |
| `closing-report` | 跨域結案文件 | 專案結案時 |

---

## 不適用場景

- 不適合純量化問卷研究（用 Google Forms / 統計工具）
- 不適合大型研究資料庫管理
- 不取代真人主持與現場觀察
- 不直接代替團隊做產品決策
- 不處理招募、預約、錄影自動化

---

## AI 角色說明

本 Skill 中 AI 扮演**教練**，不是主持人或研究員。

| AI 可以做 | AI 不能做 |
| --- | --- |
| 幫你生成測試計畫與腳本 | 替你主持真實測試 |
| 引導你整理現場筆記 | 觀察受測者非語言行為 |
| 把原始觀察轉成問題清單 | 替你做產品優先序決策 |
| 計算 SUS 分數與解讀 | 招募或預約受測者 |
| 產出 PM / 老闆版報告 | 替代真實的研究倫理判斷 |
