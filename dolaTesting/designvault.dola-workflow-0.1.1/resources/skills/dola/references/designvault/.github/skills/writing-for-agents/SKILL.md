---
name: writing-for-agents
description: 撰寫或修改給 agent 讀的文件（skill description、AGENTS.md、CLAUDE.md 裡指向某份材料的一行）時，用 context pointer 方法論檢查措辭是否有效。建立或編輯 skill、或修改 AGENTS.md/CLAUDE.md 時使用。移植自 mattpocock/skills。
license: MIT
---

# writing-for-agents

Context pointer：常駐在 agent context 裡的一個參考，指名某份 context 外的材料，並編碼抵達它的條件。skill description、AGENTS.md/CLAUDE.md 裡指向某份文件的一行，都是同一種物件——包裝不同，寫法相同。本 skill 管**措辭品質**；skill 結構（必備區塊、行數上限、frontmatter 欄位範圍）唯一權威為 `SKILL-FORMAT.md`，本 skill 不重複定義。

## 何時用

- 建立或編輯任何 skill 的 `SKILL.md`／`description`
- 修改 `AGENTS.md`、`CLAUDE.md` 或其他給 agent 讀的入口文件裡的指向句
- 懷疑某份「必讀」材料常被 agent 略過，需要判斷是措辭問題還是該 inline 化

## 輸入契約

- `pointer`：要檢查或撰寫的一句 pointer 文字（description、指向句等），required
- `material`：pointer 指向的材料內容或摘要，optional；判斷「措辭 vs inline」時需要

## 輸出契約

- 格式：Markdown 判斷結果，或修改後的 pointer 文字
- 必要內容：是否同時說明「材料是什麼」與「什麼情況該讀它（branch）」兩件事
- 降級行為：部署對象專案沒有 `SKILL-FORMAT.md` 或 `.github/skills/README.md` 時，仍以通用方法論繼續執行，不降級、不拒絕

## 執行步驟

1. 檢查 pointer 是否同時說明材料是什麼、以及觸發讀取的 branch 條件
2. 缺任一項，判定該 pointer 需要修改
3. 先修正措辭本身，不直接跳到 inline 化
4. 措辭修正後仍無法讓材料在該被觸發時被觸發，才考慮把材料 inline 進呼叫端 context
5. 問題若屬於 skill 結構（必備區塊/行數上限/frontmatter 欄位），指向 `SKILL-FORMAT.md`，不自行給出結構判斷

## 驗收條件

- 0/1：判斷是否檢查了「材料是什麼」與「觸發 branch」兩項
- 0/1：是否先嘗試修正措辭，未跳過此步驟直接判斷 inline 化
- 0/1：涉及 skill 結構問題時是否指向 `SKILL-FORMAT.md`，未自行定義結構規則

## 詳細說明

- 完整判斷清單、輸入輸出範例、frontmatter/invocation choice/router skill 說明見 SKILL-DETAIL.md
