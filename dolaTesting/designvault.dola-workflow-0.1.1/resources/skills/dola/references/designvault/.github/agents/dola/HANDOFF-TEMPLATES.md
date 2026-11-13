# Dola Handoff Templates

本檔只在 dola 實際派發任務給 Layer 1 agent 時讀取。

---

## HTML - Generate

```yaml
task: implement
target: {{target}}
mode: page
requirement: {{requirement}}
# target 僅描述頁面／元件／來源，不是輸出路徑。
# outputPath 為選填覆寫；預設值與行為以 dola/ROUTING-CONTRACT.md「輸出路徑（outputPath）」一節為準，不在此複寫。
# 使用者明確指定時才加入：outputPath: {{user_supplied_output_path}}
```

---

## HTML - Batch Generate

```yaml
task: batch
target: {{target}}
mode: batch
requirement: {{requirement}}
context: 先抽共用模板與差異規則，再展開批量頁面
# target 僅描述頁面／元件／來源，不是輸出路徑。
# outputPath 為選填覆寫；預設值與行為以 dola/ROUTING-CONTRACT.md「輸出路徑（outputPath）」一節為準，不在此複寫。
# 使用者明確指定時才加入：outputPath: {{user_supplied_output_path}}
```

---

## HTML - Tender Demo

```yaml
task: implement
mode: page
requirement: {{requirement}}
artifacts:
  pageType: {{page_type}}
# 標案 demo 快路徑，直接 handoff 給 demo-html-generator、跳過 html-generator
# （依 dola/ROUTING-CONTRACT.md「標案 HTML 單一路徑」步驟 1）。
# artifacts.outputPath 為選填覆寫；預設值與行為以 dola/ROUTING-CONTRACT.md「輸出路徑（outputPath）」一節為準，不在此複寫。
# 使用者明確指定時才加入：artifacts.outputPath: {{user_supplied_output_path}}
```

---

## Design - Review

```yaml
task: review
target: {{target}}
mode: full
constraints: [wcag-aa, mobile-first]
# 有 Figma 連線或連結、沒有截圖，且說法只有「審查設計稿」這類通用詞時，刪掉 mode，
# 由 la-design 先問要 Figma 稽核還是截圖審查（見 FIGMA-CODEGRAPH.md）。
```

---

## Design - Figma Audit

```yaml
task: review
mode: figma-audit
target: {{figma_file_page_or_section}}
applyFixes: false
extraDimensions: []
# 檢查項目、走訪範圍、計分與報告格式以 figma-audit-design-system 為準；
# dola 不在 handoff 內另列檢查清單，也不擴大範圍。
# applyFixes：使用者明確要求修正時才填 true。
# extraDimensions：使用者明確要求時才加入 tokens、a11y。
```

---

## Design - Figma Extract

```yaml
task: review
mode: figma-extract
target: {{figma_screens_or_pattern}}
confirmed: []
# 流程、審查清單、確認點與套用步驟以 figma-extract-design-system 為準；dola 不在 handoff 內另列候選。
# confirmed：使用者在審查清單或稽核報告確認過的項目與決定；第一次派發留空，用法見該 skill 輸入契約。
```

---

## Design - Plan

```yaml
task: plan
target: {{target}}
mode: full
```

---

## Design - Extend

```yaml
task: extend
target: {{target}}
mode: full
context: 舊有專案延伸，請讀取 design.md 作為 context
```

---

## Planning

```yaml
task: decompose
target: {{target}}
mode: frontend
```

---

## Implement

```yaml
task: implement
target: {{target}}
mode: component
tasks: {{tasks_artifact}}
# sourceType: prototype-html
# 使用者請求語意符合「設計師已確認的雛形/切版，要轉成 Vue 頁面」時才加入此欄位；
# 判斷不出來時省略，la-implementer 走既有一般實作清單。
```

---

## Quality

```yaml
task: review
target: {{target}}
mode: full
```
