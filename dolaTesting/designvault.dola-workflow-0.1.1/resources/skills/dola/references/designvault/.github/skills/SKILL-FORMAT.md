# Skill 分層格式規範

適用：.github/skills/ 下所有 skill 目錄。本文件為 skill 撰寫標準唯一真相；`_core/` 下標記「已廢止」的文件已停止維護，完整契約與除錯細節見 SKILL-FORMAT-DETAIL.md。

## 目的

- 把 Skill 從描述型文件升級成可量化、可驗證的契約型文件
- 讓 Agent 預設載入時只看到必要規則，避免長篇上下文污染

## 兩層結構

| 檔案 | 用途 | 行數上限 | 驗收 |
| --- | --- | --- | --- |
| SKILL.md | 快速參考，供 Agent 預設載入 | <= 50 行 | 0/1：是否包含必要欄位 |
| SKILL-DETAIL.md | 完整細節，按需讀取 | 無限制 | 0/1：是否提供範本、錯誤、驗證、除錯細節 |

## 50 行上限的例外

`e2e/_lib/registry.js` 的 `SKILL_INLINE_MANUAL` Set 目前豁免 2 個 skill 免受 50 行上限：

- `figma-audit-design-system`（127 行）
- `figma-extract-design-system`（91 行）

`e2e/validate-agents.js` 對這兩者改走「格式 C：內嵌指令書型」分支：略過行數檢查，改檢查正文是否含 `Validation checklist`（或「驗收條件」）區塊。此豁免尚未定案是否長期保留，屬既有 skill 改造波次的議題，完整書面決策脈絡見 `openspec/changes/archive/2026-07-27-consolidate-skill-authoring-standard/design.md`。

## 主規則

1. 規則必須具體且可量化，禁止模糊詞。
2. 前 15 行 SHALL 可回答「這是什麼／何時用／怎麼用」，不放長篇背景說明。
3. 必須定義輸入契約、輸出契約（含降級行為）、失敗條件與驗收條件。
4. 需要可觀測中間結果時，使用 rationale、action、check、error 等價契約；rationale 是公開的決策摘要，不得要求輸出內部推理全文或思考過程。
5. 錯誤訊息必須包含問題、可能原因、下一步。
6. 除錯必須先標出流程節點，再只展開失敗節點。
7. 驗收必須使用 0/1 硬指標，不使用主觀評分。
8. Skill 不得反向依賴 agent；規則、範例與豁免見 SKILL-FORMAT-DETAIL.md。

## SKILL.md 必備區塊

1. Frontmatter：name、description、dependencies（選填，相依的其他 skill）
2. 觸發時機：2 到 6 個具體場景
3. 輸入契約：欄位、型別、必填、限制
4. 輸出契約：格式、必要欄位、降級行為（輸入不完整時的處理方式）
5. 執行步驟：3 到 7 步摘要
6. 驗收條件：至少 3 個 0/1 檢查點
7. 詳細說明：指向 SKILL-DETAIL.md（「輸入契約 / 輸出契約」為唯一區塊名，已廢止的「呼叫契約」別名不再使用）

## 開發指引

- 先寫短版 SKILL.md，再把範本、例外、除錯流程放進 SKILL-DETAIL.md
- 若平台無法穩定解析 XML，可改用 JSON 或 Markdown 等價欄位，但語意必須一致
- 若 Skill 已穩定且通過重複驗證，建立可回滾 baseline

## 詳細說明

- 完整複製範本、XML/JSON 契約、診斷式錯誤格式、agent 解耦規則、Top-Down 除錯流程與檢查清單：SKILL-FORMAT-DETAIL.md
