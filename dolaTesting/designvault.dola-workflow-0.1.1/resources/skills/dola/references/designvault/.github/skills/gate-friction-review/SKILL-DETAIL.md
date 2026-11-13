# gate-friction-review — 詳細契約

**Version:** 1.0
**Last Updated:** 2026-09-29

## 為什麼需要這個 skill

DesignVault 的驗證層是資產：`.githooks/pre-commit` 的逐步驟檢查、`e2e/validate-agents.js` 的各項 check、`FACT_OWNERSHIP` 單一事實登錄。但每一次「檢查的是形狀不是內容」的教訓，解法都是再加一條檢查，而 repo 內沒有任何流程會問「這條閘現在還值得嗎」。

閘門建立時都有成本假設（防止某個具體損失）。假設會隨模型能力與流程成熟度失效，失效的閘不會自己消失。缺少重審機制時，驗證層會單調成長到每個人都在想辦法繞過它為止——那時損失的是整個驗證層的可信度，不只是那一條閘。

## 盤點來源清單

每次執行 SHALL 至少涵蓋以下來源，逐條列舉，不抽樣：

| 來源 | 位置 | 閘門形式 |
| --- | --- | --- |
| commit 前置檢查 | `.githooks/pre-commit` | 逐步驟，失敗即擋 commit |
| 驗證 script | `package.json` 的 `validate:*`、`check-*`、`test:*` | exit code 非 0 即失敗 |
| agent 驗證細項 | `e2e/validate-agents.js` 的編號檢查 | 個別 check 的 fail／warn |
| 路由閘門 | `.github/agents/dola/ROUTING-CONTRACT.md` | 首次需求目標閘門、風險分級義務、執行預算 |
| 熔斷 | `.github/agents/dola/REVISION-FUSE.md` | `revision_count` 門檻 |
| 行數 ratchet | `e2e/_lib/registry.js` 的啟動文件行數上限 | 超過即 fail |

## 分類：安全不變量 vs 降級候選

### 安全不變量（永不降級）

- **Layer 1 互連禁令**——`.github/agents/HIERARCHY.md` 硬規則，機械檢查於 `e2e/validate-agents.js`。放寬等於允許 agent 繞過主調度者形成任意 mesh，路由行為將不可預測。
- **`FACT_OWNERSHIP` 單一事實規則**——`e2e/_lib/registry.js`。放寬等於允許同一事實有第二份字面值，這是本 repo 反覆付出代價的失效模式。

清單的增修 SHALL 經由 OpenSpec change 提出並由使用者裁決。本 skill 執行過程中不得自行判定某項目移出清單——重審機制若能重審自己的底線，就等於提供了一條「以摩擦為由拆安全機制」的合法路徑。

### 降級候選

其餘全部。被列為候選不代表會被降級，只代表允許進入三題評估。

## 三題評估法

對每個降級候選，逐題回答，每題都要指向可觀察證據（檔案、行號、實測輸出、變更歷史）：

1. **這條閘防的成本具體是什麼？** 不接受「避免出錯」這類抽象答案。要能說出：它擋下過什麼、若不擋會發生什麼可觀察的後果。查不到任何它擋下東西的紀錄，本身就是一項證據。
2. **以當前模型能力衡量，該成本是否仍然存在？** 許多閘防的是舊模型的失效模式（context 遺失、指令漂移、無法自我檢查）。列出它建立的日期與當時的能力假設，對照現況。
3. **能否降級為預算制或建議式，而非硬阻擋？** 硬阻擋只是三階之一，不是唯一選項。

三題有任一題答不出可觀察證據時，該候選標 `insufficient-evidence` 並保留原狀。**不確定就不降級**——這與本 repo「不把 Unknown 當 Fact」的原則一致。

## 降級三階

一次只降一階，不跳階：

| 階 | 行為 | 適用 |
| --- | --- | --- |
| 硬阻擋 | 失敗即擋下操作 | 違反後果不可逆或難回溯 |
| 預算制 | 累計超過門檻才擋，未超過只計數 | 違反有成本但可容忍少量發生 |
| 建議式 | 只記錄與提示，不擋 | 違反後果可觀察且自我修正 |

預算制的參照實作是外部框架 ForgeCoreDevKit 的 `rotation-budget`：原本每次跨界都強制換 chat，改為累計計數對比預算，只有用盡才真正要求，其餘留 advisory。其降級理由與日期界線寫在程式碼註解裡，這種留痕方式即本 repo `conventions` 規範的降級三要素來源。

## 輸出範本

```text
## safety_invariants（列出，不評估）
- Layer 1 互連禁令 — .github/agents/HIERARCHY.md / e2e/validate-agents.js
- FACT_OWNERSHIP 單一事實 — e2e/_lib/registry.js

## downgrade_candidates
### {gate 名稱}
- source: {檔案:行號}
- cost: {它防的具體成本 + 證據}
- still_valid: yes | no | insufficient-evidence（附理由與證據）
- proposal: keep | 硬阻擋→預算制（門檻 N） | 預算制→建議式
```

## 執行後

本 skill 不修改任何檔案。使用者採納某項建議時，該降級 SHALL 以獨立的 OpenSpec change 提出，`proposal.md` 依 `openspec/specs/conventions/spec.md` 的「降級留痕」慣例明列三要素：降級了哪一條、以什麼可觀察證據判定它已成為純摩擦、觸發此次重審的日期界線或能力變化。

## 常見錯誤

| 錯誤 | 原因 | 下一步 |
| --- | --- | --- |
| 盤點漏掉閘門 | 只掃 `pre-commit`，沒掃 `validate-agents.js` 內的個別 check | 依盤點來源清單逐列確認，六個來源都要有輸出 |
| 建議降級安全不變量 | 未先做分類就進三題評估 | 先分類，安全不變量直接跳過評估 |
| 以「應該不需要了」結案 | 第二題沒有證據 | 標 `insufficient-evidence`，保留原狀 |
| 一次從硬阻擋降到建議式 | 跳階 | 先降一階觀察，下次重審再評估是否續降 |
