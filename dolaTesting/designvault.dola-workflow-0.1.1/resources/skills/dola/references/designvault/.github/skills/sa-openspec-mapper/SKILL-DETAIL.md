# sa-openspec-mapper — 詳細契約

**Version:** 1.0
**Last Updated:** 2026-10-05

## 來源與改動

移植自社群發布的 `sa-openspec-mapper` skill 套件（單檔 254 行 `SKILL.md` + `references/*.md` 泛用格式）。相容性評估見 `docs/sa-openspec-mapper-evaluation.md`：核心方法論（雙軸判定、五種 drift 分類、capability 判準、輸出範本）原樣保留，以下項目因 DesignVault 治理與技術棧改寫：

- 原版單檔 254 行 `SKILL.md`，拆成本專案 `SKILL-FORMAT.md` 要求的兩層契約（SKILL.md ≤50 行 + 本檔）。
- 原版 `references/evidence-policy.md`、`capability-guidelines.md`、`output-templates.md` 三檔內容合併進本檔對應章節，不再另立 `references/` 目錄（本專案標準未定義該層）。
- 原版 `scripts/scan_sa_html.py`（Python 標準庫）改寫為 `scripts/scan-sa-html.js`（Node 內建模組），因為本 repo 是純 Node/TS 生態、無既有 Python 慣例；解析邏輯與輸出欄位對齊原版，僅語言不同。
- 原版 `agents/openai.yaml` 使用 `policy.products` schema，改為本專案既有 Codex adapter schema（`interface.display_name/short_description/default_prompt` + `policy.allow_implicit_invocation`），見 `.agents/skills/sa-openspec-mapper/`。
- 輸出的 Markdown 一律使用繁體中文（台灣用語）；`CONFIRMED`/`INFERRED`/`UNKNOWN`/`CONFLICT`、drift 分類代號、CLI 指令、路徑維持原樣不譯。

## Workflow decision tree

依使用者要求選一種模式；若使用者只說「幫我轉 OpenSpec」，先做 Map，再依 Map 產 Draft Change，不要跳過證據整理：

1. **map**（預設）：SA HTML → capability map，唯讀。
2. **draft-change**：已確認 capability → `openspec/changes/<change>/` 草稿。
3. **cross-check**：SA × Mock × OpenAPI × Backend × OpenSpec 比對，找 drift/conflict。
4. **archive-readiness**：檢查 change 是否有足夠證據成為現行規格。
5. **bootstrap**：既有系統補第一版真實規格，一次處理一個 capability。

## Step 1 — 建立輸入清單

優先辨識：SA 資料夾／互動 HTML／JS/CSS 與說明；Frontend Mock／fixtures／mock handlers；既有 frontend 實作；OpenAPI/Swagger；backend 實作/測試；既有 `openspec/specs/` 與 `openspec/changes/`。對每個來源記錄路徑、類型、是否可執行/可驗證、與本次功能的關聯。只有 SA HTML 時仍可完成 Map，但「目前系統真實行為」須標未驗證。

## Step 2 — 掃描 SA HTML

```bash
node .github/skills/sa-openspec-mapper/scripts/scan-sa-html.js <sa-folder> --format markdown
node .github/skills/sa-openspec-mapper/scripts/scan-sa-html.js <sa-folder> --format json
```

掃描結果只是靜態 inventory（forms/inputs/buttons/links/selects/inline events/data-* 屬性），不等同完整互動行為，不執行 JavaScript。若環境有可操作瀏覽器，對關鍵 happy path、狀態切換、條件顯示、modal、動態欄位與錯誤情境實際操作驗證；沒有瀏覽器能力時清楚標示「未動態驗證」。不要只讀檔名判斷功能。

## Step 3 — 抽取行為證據

從頁面與互動抽取：Actor（誰操作）、Goal（業務目的）、Action（建立/修改/送出/撤回/審核/補件）、Data（欄位/附件/選項）、State（draft/submitted/paid 等）、Transition（狀態如何改變）、Rule（必填/前置條件/限制/權限）、Outcome（可觀察結果）、Unknown（原型沒說清楚的規則）。每條證據連回來源檔案/畫面/操作，不把合理猜測寫成 confirmed。

## Step 4 — Capability 判準

依序自問：這個功能可獨立命名嗎？有自己的 lifecycle/state/policy/ownership 嗎？前台/後台/API 可能共同依賴它嗎？能用一句「今天討論 X」界定範圍嗎？拆開後是否真的減少責任混淆？多數為是才適合獨立 capability。

- 好範例：`application`、`payment`、`review`、`supplement`、`exam-session`、`score`、`training`、`certificate`、`notification`
- 避免依技術層切（`frontend`/`backend`/`api`/`database`）、依畫面切（`application-list-page`/`payment-modal`）、依欄位切（`name-field`）
- 兩個候選 capability 永遠一起改且無獨立 lifecycle/ownership → 先合併；一個 capability 內含數個獨立 lifecycle/owner/policy → 可再拆
- Capability 內用 Requirement 描述行為（例：`application` 下有「建立申請」「送出申請」「送出後限制修改」），不要為每個 Requirement 各建一個 capability

Map 階段至少輸出：capability、actor、核心行為、主要狀態/轉換、SA 證據、目前實作證據、未知事項、信心狀態（範本見下方 A）。

## Step 5 — 雙軸判定

不用單一「誰優先」排序所有來源，用兩條軸：

**Intended behavior（業務意圖）** 優先序：1) 已批准的 SA/業務決策 2) 正式需求文件與驗收條件 3) 互動原型可直接觀察的流程 4) 會議紀錄/註解（需確認狀態） 5) AI 推論（永遠不能升格為 confirmed）

**Current behavior（現況事實）** 優先序：1) 可重現的 runtime/integration 行為 2) 通過的自動化測試與驗收證據 3) Backend/Frontend 實作 4) OpenAPI/Swagger 等正式 contract 5) Frontend Mock 6) 既有 OpenSpec（無驗證證據時只能當聲明） 7) SA prototype（不代表已實作）

兩軸不同時標 `SPEC_DRIFT`，不可靜默覆蓋其中一邊。

標記定義：`CONFIRMED`（來源直接支持且無已知衝突）、`INFERRED`（合理推導但來源未直接說明，不可直接寫成正式 Requirement）、`UNKNOWN`（證據不足）、`CONFLICT`（兩個以上來源給出不同答案）。

**不能從 HTML 推導的常見規則**（除非來源明確存在，不要猜）：時限、次數上限、權限矩陣、付款/退款政策、狀態保留時間、重新提交是否建立新 ID、舊附件是否沿用、API status code、資料庫 schema、排程/通知觸發時間、例外補償與 retry。

## Step 6 — 產生 OpenSpec Change 草稿

只有在 capability 邊界與核心行為已足夠確認時執行。預設建立/更新：

```text
openspec/changes/<change-name>/
├── proposal.md
├── specs/<capability>/spec.md
├── design.md      # 有必要才建立/填寫
└── tasks.md
```

Spec 寫「可觀察行為」，用 Requirement + Scenario，不塞 React component/SQL/class/framework 等實作細節。未知規則用 `NEEDS_CONFIRMATION: <問題>` 明確標記，不替使用者決定。若專案已有 OpenSpec conventions/schema，優先遵守現有結構，不因本 skill 而 fork 或魔改官方 schema。

## Step 7 — Cross-check 分類

Frontend Mock 視為「暫定 contract implementation」，不是最終 source of truth。至少比較：狀態名稱與轉換、欄位名稱/型別/必填、成功結果、錯誤/例外情境、前置條件與權限、前端顯示依賴的資料、API request/response contract（若有 OpenAPI）。

- `INTENT_GAP`：業務規則本身未定義或 SA 原型不足以回答
- `CONTRACT_GAP`：OpenAPI/Mock/OpenSpec 等 contract representation 彼此不一致
- `IMPLEMENTATION_DRIFT`：實作沒有符合已確認 contract
- `SPEC_DRIFT`：已批准的 intended behavior 與目前可重現的 current behavior 不同
- `UNKNOWN`：無法判定，需要更多證據

衝突時輸出：問題、intended evidence、current evidence、影響範圍、建議 owner（SA/frontend/backend/PM）、是否阻擋 change/archive。不自動修正全部來源，先報告衝突與建議 owner，不自行選邊。

## Step 8 — Archive readiness

只有下列條件成立才建議 archive：關鍵 Requirement/Scenario 已有對應實作證據；Frontend 與 Backend 需要共同滿足的 contract 已對齊；Mock 與正式 API 的必要差異已處理或明確標記；重要 `NEEDS_CONFIRMATION` 已解決或不影響本次 archive 範圍；`openspec validate` 通過（若 CLI 可用）；專案要求的 lint/typecheck/test/build/integration checks 已通過或清楚列出未執行原因；最終 diff 沒有把推論偷偷寫成現行規格。只有 Frontend Mock、Backend 尚未完成時，通常保持 active change，不建議 archive。

## Bootstrap existing system

舊專案不要一次生成全部 `openspec/specs/`：

```text
Capability inventory → 選一個 capability → 建 baseline change
→ 蒐集 SA/frontend/API/backend/tests 證據 → 標出 drift/unknown
→ 人工確認必要規則 → verify → archive → 下一個 capability
```

若現有 `openspec/specs/` 已有內容，先檢查是否真有實作證據，不要假設已驗證。

## 寫入安全規則

預設允許：讀 SA/程式/規格、產 Capability Map、產 drift report、提出 change 草稿內容。只有使用者明確要求實作/建立檔案時才：新增或修改 `openspec/changes/`、更新 Mock/OpenAPI/code。除非使用者明確要求且 archive/同步條件成立，不直接手改 `openspec/specs/` 當捷徑。

永遠不要：修改原始 SA HTML 來讓它「符合」規格；為了消除衝突自行發明業務規則；用 backend 現況覆蓋已批准需求而不標 drift；用 SA 原型宣稱 backend 已實作；把畫面名稱直接當 capability。

## 輸出範本

### A. Capability Map

```markdown
# SA Capability Map

## Summary
- SA source: ...
- Static scan: completed / not available
- Interactive verification: completed / not available
- Candidate capabilities: N
- Conflicts: N
- Unknowns: N

## Capability map
| Capability | Actors | Core behaviors | States / transitions | SA evidence | Implementation evidence | Status | Unknowns |
|---|---|---|---|---|---|---|---|

## Conflicts / unknowns
### [ID] [CONFLICT|UNKNOWN]
- Issue:
- Evidence:
- Impact:
- Owner to confirm:

## Recommended OpenSpec changes
| Change | Capability | Why now | Readiness |
|---|---|---|---|
```

### B. Drift report

```markdown
# Specification Drift Report

## Verdict
PASS | REVIEW | BLOCK

## Findings
### [ID] [INTENT_GAP|CONTRACT_GAP|IMPLEMENTATION_DRIFT|SPEC_DRIFT|UNKNOWN]
- Behavior:
- Intended evidence:
- Current evidence:
- Impact:
- Blocking: yes/no
- Suggested owner:
- Minimum next step:
```

### C. OpenSpec change draft

```markdown
# Change: <name>

## Proposal
### Why
...

### Scope
- ...

### Out of scope
- ...

## Capability: <capability>

### Requirement: <behavior>
The system SHALL ...

#### Scenario: <name>
- WHEN ...
- THEN ...
- AND ...

### Open questions
- NEEDS_CONFIRMATION: ...

## Tasks
### Contract
- [ ] SA behavior reviewed
- [ ] Unknown business rules resolved or scoped out
- [ ] OpenSpec behavior defined
- [ ] API contract confirmed where applicable

### Frontend
- [ ] Mock aligned
- [ ] Frontend implemented
- [ ] Frontend behavior verified

### Backend
- [ ] OpenAPI aligned where applicable
- [ ] Backend implemented
- [ ] Backend behavior verified

### Integration
- [ ] Mock vs real API compatibility checked
- [ ] Critical scenarios verified end-to-end
- [ ] OpenSpec verification completed
```

### D. Archive readiness

```markdown
# Archive Readiness

Verdict: READY | NOT_READY | PARTIAL

## Evidence
- Requirements implemented: ...
- Frontend verified: ...
- Backend verified: ...
- Contract alignment: ...
- Validation/tests: ...

## Blockers
- ...

## Non-blocking gaps
- ...
```

## 回報格式

預設先給簡潔摘要，再依任務套用上方對應範本。每次都清楚區分 `CONFIRMED`/`INFERRED`/`UNKNOWN`/`CONFLICT`，最後列出「下一個最小可驗證步驟」，不提出與目前證據無關的大型重構。
