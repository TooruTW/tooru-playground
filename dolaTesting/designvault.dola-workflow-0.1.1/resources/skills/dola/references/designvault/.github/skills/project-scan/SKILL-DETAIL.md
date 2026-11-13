---
name: project-scan-detail
description: 既有專案設計模式掃描的完整範圍、輸出格式與職責邊界。
---

# project-scan — 既有專案設計模式掃描

## Interface

**Inputs:**

- `projectPath` (`string`, required): 專案根目錄
- `includeComponents` (`boolean`, optional): 掃描現有組件（預設: true）
- `scanDepth` (`number`, optional): 掃描深度（預設: 3）

**Outputs:**

- `designMd` (`string`): 生成的 design.md 內容
- `patterns` (`object`): {colors: array, typography: object, spacing: array, components: array}
- `outputPath` (`string`): design.md 檔案路徑

**Preconditions:**

- 專案路徑有效
- 包含程式碼或設計檔案

---

## 快速開始

```text
/project-scan
```

產出 `design.md` 後，再請 design agent 依現有風格規劃延伸畫面。

---

## 掃描範圍

掃描現有專案，提取以下設計模式：

### 色彩系統

- 所有 CSS 變數（`var(--color-*)`）
- 實際使用的色彩 token 與對應用途
- 背景色、文字色、邊框色、狀態色分類

### 排版系統

- 字體堆疊（font-family）
- 字體大小 scale
- 字重（font-weight）使用規律
- 行高（line-height）規律

### 間距系統

- 間距 token（`var(--spacing-*)`）或 Tailwind utilities 使用規律
- 常見 padding / margin 組合

### 元件模式

- 現有元件清單（`src/components/`）
- 各元件的主要 props 與 slot 結構
- 共用的 class 組合與視覺模式

### 互動模式

- 五態實作慣例（hover、focus、disabled、error 的 class 命名）
- 動畫 / transition 使用方式
- GSAP 使用模式（若有）

### RWD 規律

- 使用的 Tailwind 斷點
- 常見的響應式排版模式

---

## 產出格式：design.md

```markdown
# 專案設計模式

## 色彩系統

| Token           | 值   | 用途           |
| --------------- | ---- | -------------- |
| --color-primary | #... | 主要按鈕、連結 |

...

## 排版系統

| 類別   | 規格                             |
| ------ | -------------------------------- |
| 主標題 | font-size: ..., font-weight: ... |

...

## 間距系統

常用間距：{列出}

## 元件清單

- {ComponentName}：{一句話說明用途與主要 props}
  ...

## 互動慣例

- Hover：{class 命名方式}
- Focus：{class 命名方式}
- Disabled：{class 命名方式}
- Error：{class 命名方式}

## RWD 慣例

- mobile（<768px）：{常見模式}
- tablet（768–1024px）：{常見模式}
- desktop（>1024px）：{常見模式}

## 延伸建議

{基於現有模式，新畫面應遵循的設計原則}
```

---

## 不適用場景

- 專案已有 Figma 設計稿 → 直接用 `la-design` 審查模式
- 全新專案（無現有程式碼）→ 用 `la-design` 規劃模式

---

## 與 page-generator 的職責邊界

`project-scan` 是**廣域盤點**，負責理解整個舊專案的設計與實作模式。
`page-generator` 是**窄域產生**，負責在模式已知後快速產出單一 Nunjucks HTML 頁面。

| | project-scan | page-generator |
| --- | --- | --- |
| **目的** | 理解整個專案的設計與實作模式 | 快速產出單一頁面的 HTML 草稿 |
| **輸出** | `design.md`（全局設計模式摘要） | 單一 Nunjucks HTML 檔案 |
| **適用時機** | 剛接手舊案、無設計文件 | 已知模式，只要補一頁 |

> **推薦流程**：先跑 `project-scan` 建立全局理解，再用 `page-generator` 產出具體頁面。
