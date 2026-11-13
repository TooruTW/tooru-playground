# Skills 元資訊標準（已廢止）

**狀態**：已廢止
**廢止日期**：2026-07-27
**取代者**：`.github/skills/SKILL-FORMAT.md`

`SKILL.meta.yaml` 不再作為 skill 的必要或選用元資料檔。廢止原因：採用率僅 11/46（24%），且 repo 中無任何工具讀取此檔——本文件宣稱的三個用途（自動索引生成、相依性檢查、文件生成）從未實作。

原有欄位的處理方式：
- `dependencies`——唯一有實際意義的欄位，已吸收為 `SKILL.md` frontmatter 的選用欄位，見 `SKILL-FORMAT.md` §SKILL.md 必備區塊。
- `name`／`description`——`SKILL.md` frontmatter 已有對應欄位，且已由 validator 強制。
- 索引與分類用途——已由 `.github/skills/README.md` 的索引表與分節提供，且已有 validator 雙向強制一致性。
- `has_checklist`／`has_templates`／`has_reports` 等布林旗標、`version`／`languages`／`maintainer`——無保留價值，可由檔案系統或既有機制直接推導，不吸收。

既有 11 個 `SKILL.meta.yaml` 不因本次廢止而立即刪除，改造既有 skill 使其符合現行標準時一併移除；未經改造前保留該檔不視為違規。
