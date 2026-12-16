---
name: dola-lite
description: 使用者呼叫 $dola-lite、輸入 /dola-lite，或需求模糊到還不確定要不要正式進入工作流時，做低成本初判並產出 Design Triage Packet 交給 dola。不讀大型檔案、不改檔、不產出 HTML 或程式碼。
agent-bound: true
---

# Dola-lite 低成本初判入口

## 觸發時機

- Codex 以 `$dola-lite`（或 `/skills` 選取）、Claude／Copilot／Gemini 以 `/dola-lite` 呼叫。
- 需求模糊、只是想先分類、或不確定是否要正式進入工作流。
- `dola` 在「首次需求目標閘門」後判定需求仍不足以路由時，內部轉入本流程。

## 輸入契約

- 必填 `request`：使用者原始需求。
- 可選 `context`：使用者提供的檔案、連結、截圖或指定專案。

## 輸出契約

- 格式：Design Triage Packet，欄位定義以 `.github/agents/dola-lite.agent.md` 的「輸出：Design Triage Packet」節為唯一事實來源，本檔不複寫。
- 終態僅為 `pass`、`ask-user`、`fail`。
- 降級行為：`request` 不足以判斷 `request-type` 時，`fast-path-hit: none`、`next-hint: ask-user`，只問一個真正阻塞的問題，不得猜測後直接路由。

## 執行步驟

1. 讀 `.github/agents/dola-lite.agent.md`，取得 Step 0 快路徑表與 request-type 分類表。
2. 做 Step 0 純關鍵字比對；命中且無衝突則填 `fast-path-hit` 與 `next-hint: route`。
3. 多條同時命中或皆未命中時，填 `fast-path-hit: none`，走 request-type 分類。
4. 整理 facts／assumptions／unknowns，標 `risk-level`。
5. 輸出 Design Triage Packet，交給 `dola` 做正式路由；本 skill 不自行派發。

## 邊界

- 不讀大型檔案、不改檔、不產出 HTML／程式碼／Figma 操作。
- 不啟動 `/collab`。
- 不替 `dola` 做最終 handoff 決策。

## 驗收條件

- [ ] 0/1：是否只產出 Design Triage Packet，沒有改檔或產碼。
- [ ] 0/1：Step 0 命中時是否填了 `fast-path-hit`，未命中時是否標 `none`。
- [ ] 0/1：是否把下一步交給 `dola`，而非自行派發 Layer 1 agent。

## 詳細說明

角色邊界、Step 0 快路徑表與 Packet 欄位定義見 [.github/agents/dola-lite.agent.md](../../../.github/agents/dola-lite.agent.md)。正式路由契約見 [dola skill](../dola/SKILL.md)。
