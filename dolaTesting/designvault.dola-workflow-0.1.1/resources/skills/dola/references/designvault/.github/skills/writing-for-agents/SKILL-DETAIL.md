# writing-for-agents — 詳細說明

補充 `SKILL.md` 的方法論展開、判斷清單、輸入輸出範例與診斷式錯誤格式。`SKILL.md` 為判斷內容的唯一權威；本檔只提供範例與參考資料，不重新定義判斷條件。skill **結構**（必備區塊、行數上限、frontmatter 欄位範圍）唯一權威是 `SKILL-FORMAT.md`/`SKILL-FORMAT-DETAIL.md`，本檔與 `SKILL.md` 同樣不重複定義，只在此重申一次分工邊界。

## Context pointer 概念展開

Context pointer：agent context 裡 held 住的一個參考，指名某份 context 外的材料，並編碼抵達它的條件。這個定義刻意跨越表面上不同的物件：

- 一個 skill 的 `description`
- `AGENTS.md`/`CLAUDE.md` 裡指向某份文件的一行
- 一個 skill 內部「詳細說明見 SKILL-DETAIL.md」這類段落
- 一份長文件的目錄或摘要句

以上都是「pointer」，因為它們做的是同一件事：讓 agent 在**還沒讀材料本體**的狀態下，判斷這份材料跟眼下的任務有沒有關係、要不要現在去讀。

一個合格的 pointer SHALL 做到兩件事：

1. **說明材料是什麼**——讀者不用先讀材料本體就知道裡面大概有什麼
2. **列出應該觸發讀取的 branch**——branch 是該文件處理的一個獨立情況；不同的 run 會走不同的 branch，pointer 要讓 agent 從當下的情境判斷自己是不是落在某個 branch 裡

缺任一項的 pointer 都不合格。常見的失誤是只做到第 1 項（把材料摘要寫得很漂亮，但沒說什麼情況該去讀），這種 pointer 在「材料存在」與「材料被讀到」之間留了一個缺口，agent 知道有這份東西，但沒有明確理由現在去讀它。

## 措辭優先於 inline 化的判斷順序

「必讀的材料」配上「措辭薄弱的 pointer」是一種 variance bug：不同的 run 會不會讀到那份材料，變成看運氣，而不是看規則。修這種 bug 的正確順序：

1. 先檢查 pointer 本身：材料是什麼有沒有講清楚？觸發 branch 有沒有列出來？
2. 若措辭本身有缺口，先修措辭，不要跳過這一步
3. 只有在措辭已經清楚、但材料仍然常被略過（例如 branch 太多、太細、agent 記不住）時，才考慮把材料整段 inline 進呼叫端的 context

理由：always-loaded 的 pointer 每一個字都在每一輪付出成本，所以它比文件本體需要更狠的刪減；但inline 化是用「每輪都付出更多 token 成本」去換「降低漏讀機率」，這個代價比修一句措辭高得多。沒有先確認措辭本身無法解決問題，就直接 inline，是在還沒排除便宜解法前就選了貴的解法。

## Upstream `SKILL-MECHANICS.md` 內容併入

以下併入自 upstream 的 `SKILL-MECHANICS.md`（frontmatter 契約、invocation 選擇、router skill pattern），依 openspec design.md D5 落地於本檔，不另立第三個檔案。

### Frontmatter 契約——從 pointer 角度看

skill 的 frontmatter 本身就是一組 pointer：`name` 是識別碼，`description` 是「材料是什麼＋何時該讀」的濃縮版 pointer，通常是 agent 決定要不要載入這個 skill 的唯一依據。撰寫或審查 `description` 時，用本檔「評估既有 pointer 是否合格的檢查清單」逐項核對。

### Invocation 選擇：使用者主動呼叫 vs. 模型自動觸發

一份材料要不要讓模型自動觸發，取決於「誤觸發的代價」與「漏觸發的代價」哪個更高：

- **誤觸發代價高**（例如會在使用者還沒決定要做某件事時就搶著動手）→ 措辭應明確導向「僅限使用者主動呼叫」，並在該 skill 的驗收條件加入對應 0/1 檢查點。DesignVault 目前的 `SKILL-FORMAT.md` 不支援 upstream 的 `disable-model-invocation` frontmatter 欄位；這類限制改用 `description` 措辭 + 驗收條件表達（範例：本 repo 的 `to-questionnaire`、`grill-me`）
- **漏觸發代價高**（例如忘記在建立新 skill 時檢查措辭品質，導致產出的 pointer 一直失效）→ 措辭應讓 `description` 盡量涵蓋所有該觸發的情境，允許模型自動觸發（範例：本 skill `writing-for-agents` 自身）

這是措辭層的判斷，不是新增 frontmatter 欄位；部署對象專案若使用不同的格式規範，此判斷邏輯仍適用，只是承載欄位的名稱可能不同。

### Router skill pattern

有些 skill 存在的目的不是自己執行邏輯,而是把呼叫轉給另一個 skill 或子系統（例如把使用者的觸發詞轉交給實際做事的 skill，自己只負責轉交）。這類 skill 的 pointer 品質格外重要，因為它是使用者與實際邏輯之間唯一的措辭層——若 router skill 的 `description` 沒寫清楚「轉去哪裡」與「什麼情況轉」，使用者會誤以為它自己做了什麼事，或不知道該不該呼叫它。判斷一個 router skill 的 pointer 是否合格，用下方同一套檢查清單。

## 評估既有 pointer 是否合格的檢查清單

逐項核對，任一項為 0 即判定該 pointer 需要修改：

| 檢查項 | 說明 |
| --- | --- |
| 0/1 | 是否說明了材料是什麼（不用讀材料本體就知道大概內容） |
| 0/1 | 是否列出至少一個觸發讀取的 branch（什麼情況該去讀） |
| 0/1 | 措辭是否具體（不是「相關內容見 X」這種沒有 branch 的空泛指向） |
| 0/1 | 若材料有多個 branch，是否每個 branch 都有對應的觸發描述，而非只覆蓋部分情況 |
| 0/1 | 若這是使用者主動呼叫類型的材料，措辭是否明確排除模型自動觸發 |

## 完整輸入輸出範例

**輸入**（呼叫時提供的 pointer 文字）：

```text
pointer: "詳細規則見 docs/style.md"
material: "docs/style.md 定義了三種情境的命名規則：API 端點、資料庫欄位、前端元件"
```

**輸出**（判斷結果）：

```markdown
### 判斷結果

- 材料是什麼：0（"詳細規則" 沒有說明是什麼規則，讀者不知道大概內容）
- 觸發 branch：0（"詳細" 沒有列出任何情境，讀者不知道什麼時候該去讀）
- 結論：pointer 不合格，需要修改措辭

### 建議修改

"docs/style.md 定義三種命名規則——API 端點、資料庫欄位、前端元件。撰寫或審查任一種命名時先讀對應段落。"
```

## 成功案例

- 審查 `.github/skills/grill-me/SKILL.md` 的 `description`：「對一個計畫、決策或想法跑一場深度訪談（grilling），把它磨到雙方有共識再動手。使用者主動呼叫的入口，不由模型自行觸發。」——材料是什麼（深度訪談收斂）與觸發 branch（使用者主動呼叫時）都說明了，判定合格

## 失敗案例：pointer 只有材料摘要沒有觸發條件

- **情境**：某份 `AGENTS.md` 寫著「更多規則見 `docs/rules.md`」，沒有說明 `docs/rules.md` 裡有什麼、什麼情況該去讀
- **回應方式**：先讀 `docs/rules.md` 內容摘要，改寫成同時包含材料摘要與觸發 branch 的句子；不得因為「反正之後要用到就會讀」而略過改寫

## 診斷式錯誤格式

```markdown
### error

- problem: pointer 只說明了材料是什麼，沒有列出觸發讀取的 branch
- possible_causes:
  - 撰寫時假設讀者「反正會自己判斷該不該讀」
  - 材料本身有多個情境，撰寫時只想到其中一種就收筆
- next_step: 補上至少一個明確的觸發情境；若材料有多個 branch，逐一列出對應情境
```

```markdown
### error

- problem: 無法判斷這份 pointer 該套用「使用者主動呼叫」還是「模型自動觸發」
- possible_causes:
  - 尚未評估誤觸發代價與漏觸發代價哪個更高
  - 材料本身的使用情境還不明確
- next_step: 先確認這份材料被誤觸發與漏觸發時分別造成什麼後果，代價高的那一邊決定措辭方向
```

## Top-down 除錯流程

```markdown
## Debug Flow

1. 列出流程節點：識別 pointer -> 檢查材料說明 -> 檢查觸發 branch -> 判斷 invocation 方向 -> 給出修改建議
2. 標記失敗節點（例如「檢查觸發 branch」卡住）
3. 只展開失敗節點上下文：
   - 目前 pointer 原文：<原句>
   - 缺少：<材料說明 / 觸發 branch / invocation 方向>
   - 下一步：<對應診斷式錯誤的 next_step>
4. 修改後重新跑同一節點
5. 全部節點通過後再跑「評估既有 pointer 是否合格的檢查清單」
```

## 0/1 驗收矩陣

| 檢查項 | 說明 |
| --- | --- |
| 0/1 | 判斷是否檢查了「材料是什麼」與「觸發 branch」兩項 |
| 0/1 | 是否先嘗試修正措辭，未跳過此步驟直接判斷 inline 化 |
| 0/1 | 涉及 skill 結構問題時是否指向 `SKILL-FORMAT.md`，未自行定義結構規則 |
| 0/1 | 給出的修改建議是否同時涵蓋材料說明與觸發 branch |
| 0/1 | invocation 方向判斷是否基於誤觸發/漏觸發代價比較，而非隨意選擇 |

## 邊界條件與不支援情境

- 部署對象專案沒有 `SKILL-FORMAT.md`、`.github/skills/README.md` 或任何 skill 體系，只有單一 `AGENTS.md`：方法論本體仍適用，直接把 `AGENTS.md` 裡的指向句當成 pointer 評估，不因偵測不到 DesignVault 特有機制而降級或拒絕執行
- 使用者要求本 skill 直接判斷「這份 skill 結構是否合規」（必備區塊、行數上限、frontmatter 欄位）：超出本 skill 範圍，指向 `SKILL-FORMAT.md`/`SKILL-FORMAT-DETAIL.md`，不自行給出結構性判斷
- 材料本身極短（一句話級別），沒有多個 branch 可言：此時「材料是什麼」與「觸發 branch」可能合併成同一句話表達，不強制拆成兩個獨立句子，只要兩個要素都存在即可

## Upstream 出處與授權

- 專案：[mattpocock/skills](https://github.com/mattpocock/skills/tree/main/skills/productivity/writing-for-agents)
- 授權：MIT
- upstream 定位：「Writing documents for agents. Use when creating or editing skills, or modifying AGENTS.md or CLAUDE.md.」
- upstream 另有 `SKILL-MECHANICS.md` 子檔（frontmatter、invocation choice、router skills）；DesignVault 版本併入本檔，不另立第三層檔案（見 openspec design.md D5）
- 本地版本不 vendor upstream 原始檔案，不建立版本號比對或自動同步機制（見 openspec design.md D4）
