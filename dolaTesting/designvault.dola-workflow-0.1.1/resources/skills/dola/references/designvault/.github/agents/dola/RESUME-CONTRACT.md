# Artifact-first Resume Contract

**Last Updated:** 2026-08-14

本文件定義 Copilot、Codex、Claude、Gemini 之間如何接續同一個 DesignVault 任務。

## 適用時機

本檔的 YAML schema 用於**跨平台接手、續接既有任務**——任務已進行到有明確 `current_state` 與 `next_step`，只是中途換平台或換 session。若你的情境是**模糊需求收斂**或 `dola-lite` 的 Triage Packet 升級（尚未產生 `authorization` 可填），改用 [DESIGN-CONTROL-PACKET.md](./DESIGN-CONTROL-PACKET.md) 的 Markdown 格式，不套用本檔 schema。

## 原則

跨平台續接時，active artifact 是權威來源；聊天紀錄只作輔助背景。

AI 不得因為看過先前對話就跳過 artifact 檢查，也不得在 artifact 不完整時宣告可續接。

## 續接前必讀

1. `.github/AI-MANIFEST.md`
2. `.github/AI-RULES.md`
3. `.github/agents/HIERARCHY.md`
4. 任務指定的 active artifact
5. 如需判斷模糊狀態，再讀 `.github/agents/dola/DESIGN-CONTROL-PACKET.md`

## Active artifact 最低欄位

一個可續接 artifact 至少要包含：

```yaml
current_state: <目前已完成什麼>
active_scope: <這次任務允許處理的範圍>
facts:
  - <已確認事實>
assumptions:
  - <暫時假設>
unknowns:
  - <未確認缺口>
next_step: <唯一下一步>
authorization: ok-analyze | ok-generate | ok-edit | ok-test | ok-commit | ok-pr | pending | n/a
owner_hint: dola | la-design | la-planning | la-implementer | la-quality | skill:<skill-name> | user
revision_count: <整數，見 REVISION-FUSE.md>
updated_at: YYYY-MM-DD
```

`revision_count` 續接時由 artifact 讀入，不歸零——計數只存在 session 記憶時，重啟 session 就能繞過修訂熔斷。舊 artifact 缺此欄位時視為 `0` 並補寫，同時在回報中標示這是缺欄位的推定值，不當作已確認事實。讀入的計數已達 [REVISION-FUSE.md](./REVISION-FUSE.md) 門檻時，直接進入 `ask-user`，不得先執行一輪修訂。

## 可續接條件

符合全部條件才可續接：

- 找得到 active artifact
- artifact 有 current state 與唯一 next step
- next step 與 authorization 相容
- target path、URL、Figma、截圖或輸出目標明確
- 沒有未解的 high-risk unknown

## 不可續接時

若 artifact 不足，輸出一個阻塞狀態，只問一個必要問題：

```text
目前無法安全續接，缺少 <缺口>。請提供 <唯一需要的資料>。
```

## 平台交接範例

- Claude 完成設計審查後，把結果寫成 design review artifact。
- Codex 接手前端實作時，只讀 artifact 的 current state、next step、target path 與 acceptance criteria。
- Gemini 接手長上下文整理時，先壓縮成新的 artifact，再交回 dola 判斷下一步。

## 禁止事項

- 禁止把聊天記錄當成唯一依據。
- 禁止跳過 artifact 直接改檔。
- 禁止用平台能力差異覆蓋 `.github/agents/HIERARCHY.md`。
- 禁止在 authorization 不足時自行擴權。
