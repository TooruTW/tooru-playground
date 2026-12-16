---
name: defensive-design
description: 從四個層面稽核 UI 設計韌性：五狀態完整性、Nielsen 啟發式（#1、#4、#5、#9）、版面韌性與 DesignOps 健康度。設計完成後、工程交接前，或 PR 審查時作為設計 QA 檢查點使用。
license: MIT
caller: la-design
metadata:
  author: Anonymous
  version: "1.0"
---

# defensive-design

UI 設計 QA skill，用於交付前檢查五態完整性、核心 heuristic、佈局韌性與 DesignOps 維護性。

## 何時用

- 設計完成後、交工程前
- PR review 期間要補做設計 QA
- 需要明確的 Allow / Revise / Block 簽核判斷

## 快速判斷

- 輸入可用功能描述、設計稿描述或 git diff
- 依序看：五態、Nielsen、layout、designops
- 報告模板看 `reports/audit-report.template.md`
- 決策標準看 `reports/decision-matrix.md`

## 輸入契約

- designSpec: string，required，設計描述或 Figma 連結
- userProfile: string，required，使用者角色與背景
- auditLayers: string[]，optional，限縮審查層（five-states / heuristics / layout / designops），預設全部

## 輸出契約

- 格式：依 `reports/audit-report.template.md` 產出的 Markdown 報告
- 必要欄位：findings（layer/severity/description/recommendation）、designHealth、priorityOrder
- 降級行為：設計描述不清晰時，仍需指出具體模糊點並要求補充，不得憑空假設細節

## 驗收條件

- 0/1：是否依序完成四層審查（五態 → Nielsen → layout → designops），未跳層
- 0/1：簽核結果是否為 Allow / Revise / Block 三者之一並附理由
- 0/1：找到的問題是否都附具體建議，而非只列缺失

## 詳細說明

- Persona、輸入範例、五態順序、輸出格式與報告路徑：`SKILL-DETAIL.md`
- 使用說明：`README.md`
