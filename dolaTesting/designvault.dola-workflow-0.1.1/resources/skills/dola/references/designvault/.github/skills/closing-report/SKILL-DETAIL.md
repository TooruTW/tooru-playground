---
name: closing-report-detail
description: 結案文件草稿產出的完整來源域、輸出內容與審閱流程。
caller: dola
---

# closing-report — 結案文件草稿產出

## Interface

**Inputs:**

- `projectPath` (`string`, required): 專案根目錄
- `reportType` (`string`, optional): "full" | "design-only" | "ux-only"（預設: "full"）
- `outputPath` (`string`, optional): 報告輸出路徑，不指定則寫入 `output/closing-reports/YYYY-MM-DD-closing.md`

**Outputs:**

- `reportDraft` (`string`): 結案文件草稿（Markdown）
- `outputPath` (`string`): 寫出路徑，預設 `output/closing-reports/YYYY-MM-DD-closing.md`
- `artifactsSummary` (`object`): 讀取的 artifacts 統計
- `reviewNeeded` (`array`): 需要人工審閱的段落

**Preconditions:**

- 專案包含設計或前端 artifacts
- 使用者有讀權限
- `output/closing-reports/` 目錄可寫入

---

## 快速開始

```text
/closing-report
```

AI 跨域讀取所有可用 artifacts，自動產出草稿。使用者審閱後定稿。

---

## 讀取來源（跨域）

| 來源域 | 讀取內容 |
| --- | --- |
| 設計域 | 設計規範、Figma 審查報告、design.md、UX 文件 |
| 前端域 | 實作摘要、程式碼審查結果 |
| 品質域 | 五態 / RWD 驗證結果、code review 結論 |
| A11y 域 | a11y 稽核報告（若有執行） |

---

## 產出內容

### 設計理念

- 設計目標與核心設計決策
- 使用者需求對應設計解法
- 設計系統應用說明

### 易用性分析

- 使用流程評估（流暢度、直覺性）
- 五態設計的易用性說明
- RWD 跨裝置體驗評估
- 無障礙合規摘要（若有 a11y 稽核）

### 技術實作摘要

- 使用技術棧說明
- 主要組件與實作決策
- 已知限制或技術債（若有）

### 建議與後續

- 改善建議（優先度分級）
- 待觀察事項
- 下一版本規劃方向（若有）

---

## 產出流程

1. AI 讀取所有可用 artifacts
2. AI 產出草稿（標記不確定或缺少資料的地方）
3. 草稿交使用者審閱
4. 使用者修改確認後定稿

草稿中若有無法從 artifacts 取得的資訊，會標記 `[待補充]`。

---

## 輸出路徑

依使用者指定輸出路徑；若未指定，先詢問再輸出。

---

## 不適用場景

- 只需要 UX 流程與組件規範 → 用 `/ux-docs`（純設計域）
- 需要掃描現有設計模式 → 先用 `/project-scan`
