# Skill 分層格式規範詳解

適用：.github/skills/ 下所有 skill 目錄

這份 detail 檔提供完整契約、複製範本、錯誤格式、Top-Down 除錯流程與修改後檢查清單。

---

## 目的

這份規範用來確保每個 Skill 都符合以下要求：

- 指令具體且可量化
- 輸入輸出格式固定，可重複驗證
- 執行過程可觀測，不允許黑盒式靜默失敗
- 錯誤訊息具備診斷性
- 除錯採 top-down 漸進式展開
- 修改後能用 0/1 硬指標驗收

---

## 核心原則

### 1. 規則必須可量化

- 禁止使用「整理好」「寫清楚」「處理一下」這類模糊詞
- 必須明確定義輸入欄位、輸出欄位、必填條件、允許值與失敗條件
- 若輸出有格式要求，必須提供可直接複製的範本

### 2. 執行過程必須可觀測

- Skill 若需要揭露決策脈絡，應使用可公開的決策摘要，不得依賴黑盒描述
- 建議用固定區塊：rationale、action、check、error
- 若平台不適合輸出 XML，可改用等價的 JSON 或 Markdown 區塊，但欄位語意必須一致

### 3. 錯誤必須可診斷

- 每個錯誤訊息至少包含三項：發生了什麼、可能原因、下一步行動
- 禁止只回傳 Error Code、失敗、unknown error

### 4. 除錯必須漸進展開

- 先列出流程節點，再指出失敗節點
- 只對失敗節點展開詳細上下文
- 禁止一次傾倒完整長日誌，導致上下文腐蝕

### 5. 驗收必須是二元硬指標

- 每次修改後必須能回答 yes 或 no
- 範例：格式是否完全符合、必要欄位是否齊全、錯誤訊息是否含三要素

---

## SKILL.md 必要內容

SKILL.md 只保留快速判斷所需資訊，不放長篇背景說明。前 15 行 SHALL 可回答「這是什麼／何時用／怎麼用」——這是唯一吸收自 `_core/SKILL-WRITING-GUIDE.md` 的原則；該文件其餘主張（emoji 標題結構、≤300 行上限）與本標準衝突，已隨該文件一併廢止。

必備區塊：

1. Frontmatter：name、description、dependencies（選填；相依的其他 skill，取代已廢止的 `SKILL.meta.yaml`）
2. 觸發時機：列出 2 到 6 個具體場景
3. 輸入契約：欄位名稱、型別、必填與限制
4. 輸出契約：固定格式、必要欄位、降級行為（輸入不完整時的處理方式，例如「若未提供 URL，改以描述文字進行抽象審查」；不得靜默失敗）
5. 執行步驟：3 到 7 步，每步只寫動詞導向摘要
6. 驗收條件：至少 3 個 0/1 檢查點
7. 詳細說明指向 SKILL-DETAIL.md

「輸入契約 / 輸出契約」為唯一區塊名。已廢止的 `_core/SKILL-INVOCATION.md` 曾定義「呼叫契約」單一區塊（輸入 / 輸出 / 降級行為）作為別名，因遷移成本不對稱（現況 0 個 skill 採用，9 個已用「輸入契約 / 輸出契約」）而不採用；其「降級行為」子項已吸收進上方輸出契約定義。

---

## Skill 不得反向依賴 Agent

此規則吸收自已廢止的 `_core/SKILL-INVOCATION.md` 規則 1，並補上原文缺少的豁免機制。

`SKILL.md` 正文 SHALL NOT：
- 包含指向特定 agent 名稱的引用（如「dola 會呼叫此 skill」）
- 假設某 agent 存在作為執行前提
- 使用僅對特定 agent 有意義的輸入說明

`SKILL.md` SHALL 使用與 agent 無關的通用語言：
- ✅ `呼叫方需提供以下輸入：`
- ✅ `執行後輸出：`
- ❌ `dola 啟用此 skill 時：`

**豁免**：當 skill 的功能定義本身即以特定 agent 為對象（例如 agent 路由參考表、特定 agent 的輸入整理器），該 skill SHALL 在 frontmatter 明確宣告其 agent 綁定關係，已宣告者不視為違規。宣告方式：既有的 `caller: <agent-name>` 欄位（沿用既有慣例，25/46 個 skill 已使用）視為有效宣告；若 skill 綁定多個或不特定的 agent 而不適用單一 `caller` 值，改用 `agent-bound: true`。豁免清單的具體判定標準與初始成員，由既有 skill 改造波次逐案認定。

**驗證等級**：此規則的機器檢查一律為 `warn`（不論是否為本次新增或修改），因豁免判定標準尚未定案，對新增內容直接 `fail` 會產生誤判。待既有 skill 改造波次完成、該類違規數歸零後，由該波次的 change 負責升級為 `fail`。

Agent 引用 skill 時使用的三欄格式（Skill / 啟用條件 / 輸出承諾）屬 agent 層規範，定義於 `.github/agents/HIERARCHY-DETAIL.md`，不屬本標準範圍。

---

## SKILL.md 複製範本

```md
---
name: <skill-name>
description: <一句話描述，需指出輸入與產出>
---

# <skill-name>

## 觸發時機

- <場景 1：具體任務或關鍵字>
- <場景 2>
- <場景 3>

## 輸入契約

- input: <type>，required，限制：<enum / 格式 / 上限>
- context: <type>，optional，限制：<條件>

## 輸出契約

- 格式：XML | JSON | Markdown
- 必要區塊：rationale、action、check
- 失敗時必須回傳：error

## 執行步驟

1. 驗證輸入是否完整
2. 判斷目前任務節點與依賴
3. 產出結構化結果或呼叫工具
4. 執行二元檢查
5. 失敗時回傳診斷式錯誤

## 驗收條件

- 0/1：是否輸出固定格式
- 0/1：是否包含所有必要欄位
- 0/1：錯誤訊息是否含問題、原因、下一步

## 詳細說明

- 完整範本、邊界條件、除錯流程見 SKILL-DETAIL.md
```

---

## SKILL-DETAIL.md 必要內容

SKILL-DETAIL.md 必須補齊以下內容：

- 完整輸入輸出 Schema
- 可直接複製的輸出範本
- 成功案例與失敗案例
- 診斷式錯誤格式
- Top-down 除錯流程
- 0/1 驗收矩陣
- 邊界條件與不支援情境

不應重複 SKILL.md 已有的觸發時機摘要；應專注於可執行細節。

---

## 建議輸出格式

若 Skill 需要可觀測的中間結果，優先使用 XML 契約；但在正式採用前，必須先做一次平台相容性 smoke test，確認 Agent 平台能穩定保留標籤結構、換行與巢狀節點。

0/1 相容性檢查：

- 0/1：平台是否完整保留 opening / closing tags
- 0/1：巢狀節點是否不被自動攤平
- 0/1：工具調用前後是否不會破壞 XML 結構

若以上任一項為 0，改用 JSON fallback；不得在未驗證的平台上直接把 XML 當成唯一契約。

### XML 契約範本

```xml
<skill-response>
  <rationale>
    <task>目前要解的任務</task>
    <node>目前定位的流程節點</node>
    <assumptions>
      <item>假設 1</item>
      <item>假設 2</item>
    </assumptions>
    <decision>為何採用這一步</decision>
  </rationale>
  <action>
    <step index="1">具體動作</step>
    <step index="2">具體動作</step>
  </action>
  <check>
    <item key="format-valid">1</item>
    <item key="required-fields-present">1</item>
    <item key="tool-params-valid">0</item>
  </check>
  <error>
    <problem>缺少必要欄位 projectId</problem>
    <possible-causes>
      <item>呼叫端未傳入 projectId</item>
      <item>欄位名稱拼錯為 projectID</item>
    </possible-causes>
    <next-step>補入 projectId 後重試；若來源不明，先列出上游節點輸入映射表</next-step>
  </error>
</skill-response>
```

說明：

- rationale 是公開的決策摘要，不是私有推理全文；不得要求輸出內部推理全文或思考過程
- action 只寫已執行或即將執行的明確動作
- check 一律使用 0 或 1
- error 僅在失敗或阻塞時輸出；成功時可省略

### JSON fallback 範本

```json
{
  "rationale": {
    "task": "目前要解的任務",
    "node": "目前定位的流程節點",
    "assumptions": ["假設 1", "假設 2"],
    "decision": "為何採用這一步"
  },
  "action": [
    { "step": 1, "value": "具體動作" },
    { "step": 2, "value": "具體動作" }
  ],
  "check": {
    "formatValid": 1,
    "requiredFieldsPresent": 1,
    "toolParamsValid": 0
  },
  "error": {
    "problem": "缺少必要欄位 projectId",
    "possibleCauses": ["呼叫端未傳入 projectId", "欄位名稱拼錯為 projectID"],
    "nextStep": "補入 projectId 後重試；若來源不明，先列出上游節點輸入映射表"
  }
}
```

要求：

- XML 與 JSON 的欄位語意必須一致
- 不能因切換格式而刪掉 rationale、action、check、error 任一區塊

---

## 診斷式錯誤範本

```md
### error

- problem: <具體失敗點>
- possible_causes:
  - <原因 1>
  - <原因 2>
- next_step: <建議修復動作或替代路徑>
```

合格條件：

- 0/1：是否明確指出單一失敗點
- 0/1：是否列出至少 2 個可能原因
- 0/1：是否提供可執行的下一步

---

## Top-Down 除錯範本

```md
## Debug Flow

1. 列出流程節點：input-parse -> validate -> dispatch -> tool-call -> output-format
2. 標記失敗節點：tool-call
3. 只展開失敗節點上下文：
   - tool name: <tool>
   - params: <sanitized params>
   - expected: <預期結果>
   - actual: <實際錯誤>
4. 修正後重新跑同一節點
5. 再跑完整 0/1 驗收
```

---

## 修改後檢查清單

每次新增或修改 Skill，都必須逐項確認：

- 0/1：SKILL.md 是否 <= 50 行
- 0/1：SKILL.md 是否含輸入契約、輸出契約（含降級行為）、步驟、驗收條件
- 0/1：SKILL-DETAIL.md 是否含完整範本
- 0/1：是否定義診斷式錯誤格式
- 0/1：是否提供 top-down 除錯流程
- 0/1：是否避免模糊詞與主觀評分
- 0/1：規則描述是否與實際工具或程式行為一致
- 0/1：若使用 XML，是否先完成平台相容性 smoke test
- 0/1：正文是否未反向依賴 agent（或已在 frontmatter 宣告豁免）

---

## 開發指引

- 重構時先保留原 SKILL.md 全文為 SKILL-DETAIL.md，再縮寫 SKILL.md
- SKILL.md 每新增一行，都要先問這行是否能移到 DETAIL
- 新 Skill 若要求中間過程可觀測，優先採用本文件的 rationale/action/check/error 契約
- 若 Skill 已穩定且通過重複驗證，應建立可回滾 baseline
