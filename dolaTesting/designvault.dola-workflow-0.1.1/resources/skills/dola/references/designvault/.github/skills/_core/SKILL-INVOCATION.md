# Skill Invocation Contract（已廢止）

**狀態**：已廢止
**廢止日期**：2026-07-27
**取代者**：`.github/skills/SKILL-FORMAT.md`、`.github/skills/SKILL-FORMAT-DETAIL.md`、`.github/agents/HIERARCHY-DETAIL.md`

本文件已停止維護。原有三項條款的吸收去向：

1. **標準引用格式**（agent 引用 skill 的三欄格式：Skill / 啟用條件 / 輸出承諾）——已移至 `.github/agents/HIERARCHY-DETAIL.md` §Agent 引用 Skill 的標準格式。這是 agent 層規範，不屬 skill 撰寫標準範圍。
2. **規則 1：Skill 不得反向依賴 Agent**——已吸收至 `.github/skills/SKILL-FORMAT-DETAIL.md` §Skill 不得反向依賴 Agent，並補上原文缺少的 frontmatter 豁免宣告機制（原規則未定義任何例外，導致 `agent-dispatch-center`、`dola-intake` 這類本質即綁定 agent 的 skill 會被誤判）。
3. **規則 2：每個 Skill 必須宣告呼叫契約**——「呼叫契約」區塊名已廢止，改用 `SKILL-FORMAT.md` 既有的「輸入契約 / 輸出契約」；其「降級行為」子項已吸收進輸出契約定義。
