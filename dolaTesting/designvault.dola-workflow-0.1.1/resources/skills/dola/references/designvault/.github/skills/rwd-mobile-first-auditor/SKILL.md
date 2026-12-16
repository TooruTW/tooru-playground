---
name: rwd-mobile-first-auditor
description: |
  稽核 RWD 設計與程式碼是否符合行動優先索引要求。
  確保行動版與桌面版內容一致、最佳化 Core Web Vitals、驗證 SEO 結構，
  並產出符合 Google 行動優先索引標準的合規報告。
license: MIT
caller: la-quality
metadata:
  author: Anonymous
  version: "2.0"
---

## 觸發時機

需要驗證 RWD / 行動優先合規時（設計稿或程式碼）

## 步驟

1. 內容等價性 — 行動端是否隱藏 `<h1>`–`<h6>` 或重要內容（禁止 `display:none` 隱藏 SEO 類內容）
2. Core Web Vitals — CLS / LCP / INP 優化、圖片 srcset
3. 響應式佈局 — 斷點規則、文字寬度、觸控目標尺寸
4. 結構化資料 — JSON-LD / Schema.org 完整性
5. SEO 稽核 — H1–H6 階層、連結、Sitemap
6. 產出報告至 `outputPath`

## 輸入契約

- `auditTarget`: `enum(design/code/both)`，required
- `designPath`: `string`，optional；`auditTarget` 含 design 時需提供
- `codePath`: `string`，optional；`auditTarget` 含 code 時需提供
- `outputPath`: `string`，optional；預設 `output/rwd-audits/YYYY-MM-DD-{target}.md`

## 輸出契約

- 格式：Markdown 審計報告，含置頂決策結論（Allow/Revise/Block）、審查摘要表、詳細發現、簽核區
- 必要欄位：`contentParity`、`cwvScores`、`seoCompliance`、`report`、`outputPath`
- 降級行為：`auditTarget` 需要的 `designPath` 或 `codePath` 缺失時，該層級標記「無法檢查」並列入報告，不得略過不提

## 驗收條件

- 0/1：報告是否置頂決策結論（Allow/Revise/Block）
- 0/1：內容等價性、Core Web Vitals、SEO 三層是否都有明確 Pass/Warning/Fail 結果
- 0/1：High 優先度問題是否標示 Block 與 SLA

> 完整檢查清單、修復指南、報告範本見 SKILL-DETAIL.md
