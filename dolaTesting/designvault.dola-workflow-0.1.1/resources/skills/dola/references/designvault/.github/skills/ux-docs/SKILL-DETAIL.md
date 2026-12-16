---
name: ux-docs-detail
description: UX 文件產出的完整來源、輸出章節與使用邊界。
caller: dola
---

# ux-docs — UX 文件產出

## Interface

**Inputs:**

- `artifactPaths` (`array[string]`, optional): 自訂 artifacts 路徑清單
- `docFormat` (`string`, optional): "markdown" | "html"（預設: "markdown"）
- `includeComponents` (`boolean`, optional): 包含組件使用指南（預設: true）
- `outputPath` (`string`, optional): 文件輸出路徑，不指定則寫入 `output/ux-docs/YYYY-MM-DD-ux-docs.md`

**Outputs:**

- `uxDocument` (`string`): UX 文件內容
- `outputPath` (`string`): 輸出檔案路徑，預設 `output/ux-docs/YYYY-MM-DD-ux-docs.md`
- `sections` (`array`): 文件章節清單

**Preconditions:**

- 設計域 artifacts 存在
- 專案結構清晰
- `output/ux-docs/` 目錄可寫入

---

## 快速開始

```text
/ux-docs
```

讀取現有設計域 artifacts（設計規範、Figma 審查報告、design.md），整理成開發者可用的 UX 文件。

---

## 讀取來源

- `la-design` 產出的設計規範文件
- OpenSpec change 中的 proposal.md、design.md
- workspace 中的 `/project-scan` 產出的 design.md（若有）
- Figma 審查報告（若有）

---

## 產出內容

### 使用者流程

- 主要使用情境與流程說明
- 頁面 / 畫面流轉圖（文字版）
- 各流程的邊界條件與例外處理

### 組件使用規範

- 各組件的使用時機（何時用、何時不用）
- Props 說明與使用範例
- 禁止使用方式

### 互動規範

- 五態規格說明（何時觸發、視覺表現）
- 動畫與 transition 規範
- 鍵盤操作說明

### RWD 規範

- 各斷點的佈局說明
- 元素在不同裝置的行為差異

---

## 輸出路徑

依使用者指定，或預設輸出到 `docs/ux/`。

---

## 不適用場景

- 需要包含實作後數據或 a11y 稽核結果 → 用 `/closing-report`
- 需要掃描既有專案設計模式 → 先用 `/project-scan`
