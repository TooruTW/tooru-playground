# openspec-gap-audit — 詳細契約

**Version:** 1.0
**Last Updated:** 2026-08-17

## 來源與改動

移植自 `D:\github\Ai-agent\skills\ops\openspec-gap-audit\SKILL.md`（`ops:openspec-gap-audit`）。核心稽核方法論（能力分組、分類邏輯、report 形狀、stop conditions）原樣保留；以下項目因 DesignVault 的單一/指定 repo 使用情境而改寫：

- 原版假設在 `Ai-agent` 工作區內執行，透過 `architecture/repos.json` 解析「canonical 六個 repo」；DesignVault 版本改為 `scope` 直接指定目標 repo 路徑（預設目前工作 repo），不假設多庫工作區存在。
- 原版第 7 節列了六個 canonical repo 各自的固定 check 指令（`bash scripts/preflight.sh --strict`、`npm run check:ci` 等）；DesignVault 版本改為讀取目標 repo 自身 `package.json`/`Makefile`/CI 設定找出其文件化的 check 指令，找不到則退化為 `openspec validate`（若 CLI 可用）或靜態檔案檢視（並標明為 static evidence，不得回報為 strict validation）。
- 原版 `@import _lib/surgical-execution.md` 引用 Ai-agent 專屬共用庫；DesignVault 無對應檔案，改為直接在本檔內載明「不促成正式變更、需使用者核准才能 apply/archive」等同等紀律，見下方 Core Rules 第 6-7 條與 Stop Conditions。
- 輸出的 Markdown 一律使用繁體中文（台灣用語），檔名、識別碼、CLI 指令、路徑與機器可讀標記維持原樣不譯。

## Core Rules

1. 視 `openspec/specs/` 為 canonical truth；視 `openspec/changes/` 為進行中的 proposal，`openspec/changes/archive/` 為歷史紀錄——兩者都不等於現有覆蓋。
2. 稽核能力（capability）與工作流程，不稽核檔案數量。不為每個 helper、元件或生成檔案各自建一份 spec。
3. 若既有 umbrella spec 已擁有該行為，優先擴充它；只有在能力具備明確邊界、生命週期或驗證契約時才新建 spec。
4. 只有在有實作證據、且有一個通過的檢查或測試支持時，才標記行為為 `implemented`。日期、README 宣稱或 active delta 都不算實作證據。
5. 分類彼此互斥：
   - `covered`：實作、canonical 需求/情境、驗證證據三者一致。
   - `partial`：canonical spec 存在，但實作、情境或驗證證據不完整。
   - `missing`：實作與有意義的檢查存在，但沒有 canonical 需求涵蓋該行為。
   - `proposal-only`：行為只出現在 active change 中，不是 canonical truth。
   - `aspirational`：canonical spec 宣稱行為，但沒有實作證據。
   - `blocked`：證據無法檢視，或 repo 契約不可得。
6. 除非使用者在當前對話中明確核准該確切動作，且對應治理流程已滿足，本 skill 執行期間不得封存、合併、push、刪除分支，或促成 proposal 成為正式變更。
7. `mode: apply` 只準備可審查的 OpenSpec 新增內容，不代表已核准落地；正式收斂仍需經過該 repo 的 archive 流程與使用者核准。

## Workflow（完整 6 步）

### 1. 路由與快照

1. 解析 `scope` 對應的 repo 路徑；找不到或不可讀時標 `blocked` 並說明原因。
2. 記錄分支、dirty state、遠端可用性，以及 `openspec/` 是否存在，再開始解讀實作證據。
3. 讀該 repo 自身的 agent 指南（如 `AGENTS.md`、`CLAUDE.md`）與 `openspec/project.md`（若有），再解讀何謂「實作證據」。
4. 執行 `git status --short --branch`，保留無關變更；不 reset 或 clean 工作目錄。

### 2. 盤點實作面

優先檢視最小可觀察的面向：

- package scripts、Make target 或文件化的 CI 入口
- 可執行 script、workflow 檔、webhook 入口、公開路由 owner
- schema、contract checker、validator、parser、queue transition、sync 工具
- 能證明行為或拒絕不安全狀態的聚焦測試
- 鄰近的 README 或交接文件，用來判斷 ownership 邊界

排除 `node_modules`、`dist`、生成輸出、vendor 原始碼、快取，以及沒有對外可觀察契約的低階 helper。記錄具體路徑與指令作為證據。

### 3. 建立能力分組

把相關檔案分組成一個 capability 或 workflow，每組須寫明：

```text
capability: <穩定的行為名稱>
owner: <repo>
implementation: <路徑與入口>
boundary: <這個行為擁有什麼、不擁有什麼>
validation: <測試/檢查指令與觀察到的結果>
```

好的分組描述一條內容流水線、intake 生命週期、公開站台契約、候選目錄、workflow registry、跨 repo runner 或 sync 邊界。壞的分組只描述單一函式、CSS class、fixture 或生成資產。

### 4. 對照 canonical spec

讀 `openspec/specs/` 底下相關檔案，把每個能力對到明確的需求與情境。接著單獨檢視 active change，記錄它們是否只是 proposal。不把 active delta 算作 canonical 覆蓋。

對每個能力，找出成本最低的判別檢查：

- 既有的聚焦單元測試或 contract 測試
- repo 原生的檢查指令
- `openspec validate --specs --strict` 或 `openspec validate --all --strict`
- 沒有可執行檢查時，直接做原始碼檢視，並明確標為 static evidence

若檢查結果推翻初步分類，更新矩陣，不要硬塞進 missing 分類。

### 5. 產出稽核報告

矩陣欄位：

| Repository | Capability | Implementation evidence | Canonical spec | Active delta | Validation evidence | Classification | Next action |
| ---------- | ---------- | ------------------------ | --------------- | -------------- | --------------------- | ---------------- | ------------- |

排序依風險與槓桿：

1. 已實作但沒有 canonical spec 的行為
2. canonical spec 與實作互相矛盾
3. partial spec 且缺口明確
4. aspirational 或過時宣稱
5. 低價值的 helper 層級落差

一律附一段「Not a Gap」，列出已覆蓋的能力，避免之後重複建立 spec。

### 6. 規劃或套用可審查的變更、驗證、交接

- `mode: plan` 只回傳分組後的變更計畫。
- `mode: apply` 可用該 repo 的原生 CLI 建立一個 OpenSpec change，須寫：`proposal.md`（為何真實實作需要 canonical 契約）、`design.md`（證據、範圍、明確排除項）、`tasks.md`（規格、驗證、審查、archive 前置條件）、`specs/<capability>/spec.md`（`ADDED`/`MODIFIED`/`REMOVED` 需求，附 `#### Scenario:`）。每條需求須用 `SHALL` 或 `MUST`，且至少一個可觀察情境。保留既有公開 API，不得因為要記錄行為而順帶改動 runtime 程式碼。實作證據不足時，寫計畫或 aspirational 註記，不得標記為 implemented。
- Apply 後先跑最窄的檢查，再視需要放寬：`openspec validate --changes --strict`、`git diff --check`，以及該 repo 自身文件化的檢查指令；找不到文件化指令時，在報告中列出這個缺口，不得自行假設一個。`mode: verify` 可在該檢查後執行 `openspec validate --all --strict`，並把既有失敗與本次新變更引入的失敗分開回報。不得在沒有對應指令結果時把任務標記完成。
- 交接時回傳落差矩陣、變更路徑、驗證結果、剩餘的人工決策。只有在所有任務、檢查、獨立審查與 repo 治理要求的使用者核准都完成後，才透過明確的 OpenSpec archive 流程封存變更。本 skill 準備證據，不會悄悄把 proposal 升級為 canonical truth。

## Stop Conditions

出現以下情況時停止並回報 `blocked` 或 `partial`：

- repo 歸屬或目標 OpenSpec root 無法解析
- 工作目錄髒污或有並行修改，導致證據不可信
- 檢查失敗且無法把失敗範圍限定在本次稽核之內
- 實作與規格支持不同行為，且沒有明確 owner 可裁決
- 提議的變更需要 runtime 程式碼、架構或政策決策，超出文件範圍

## Report Template

```markdown
# OpenSpec Implementation Coverage Audit

Scope: <repo>
Mode: <audit|plan|apply|verify>

## Findings

| Repository | Capability | Classification | Evidence | Canonical spec | Next action |
| ---------- | ---------- | --------------- | -------- | --------------- | ------------- |

## Not a Gap

- <capability>：由 <spec> 覆蓋，並由 <指令> 驗證

## Proposed Changes

- <repo>：<change name> — <spec 分組>

## Verification

- `<指令>`：<結果>

## Human Decisions

- <核准、產品判斷，或未解決的 ownership>
```
