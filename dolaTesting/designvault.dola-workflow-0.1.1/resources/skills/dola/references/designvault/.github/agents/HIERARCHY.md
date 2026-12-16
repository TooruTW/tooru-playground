# Agent Hierarchy

**Version:** 2.3
**Last Updated:** 2026-10-22

本文件只保留主架構與硬規則。完整 payload、合法值與流程細節見 [HIERARCHY-DETAIL.md](./HIERARCHY-DETAIL.md)。

所有 coding 類任務一律先遵守 `.github/AI-RULES.md` 指向的 Ponytail skill（`.github/skills/ponytail/SKILL.md`），再依本文件決定路由與 handoff。

## 主架構

```text
                    dola-lite
                        |
                       dola
                        |
      ------------------------------------------------
      |              |              |        |        |
  la-design   html-generator   la-planning implement quality
                  |
        -------------------------
        |                       |
demo-html-generator project-html-extender
(標案快路徑可由 dola 直接呼叫)
```

## Agent 清單

| 分類      | Agent                   | 職責                                                                           | thinking | model          |
| --------- | ----------------------- | ------------------------------------------------------------------------------ | -------- | -------------- |
| 前置入口  | `dola-lite`             | 低成本需求初判、Step 0 快路徑比對、產出 Design Triage Packet，不直接實作      | `low`    | `fast`         |
| 主調度    | `dola`                  | 判斷路由、評估回呼、決定下一步                                                 | `auto`   | `smart`        |
| 核心      | `la-design`             | 設計規劃與審查                                                                 | `medium` | `smart`        |
| 核心      | `html-generator`        | 模糊 HTML 需求入口 (緩衝區)，轉派 demo 或既有延伸                              | `low`    | `fast`         |
| 核心      | `la-planning`           | 任務拆解                                                                       | `low`    | `fast`         |
| 核心      | `la-implementer`        | 程式碼實作                                                                     | `low`    | `smart`        |
| 核心      | `la-quality`            | 品質審查、設計稿一致性、a11y                                                   | `medium` | `fast`/`smart` |
| HTML 執行 | `demo-html-generator`   | 標案型靜態 HTML demo；後台類統一沿用 `admin-html-generator-kit` 的合併公版規則 | `low`    | `fast`         |
| HTML 執行 | `project-html-extender` | 既有專案頁面延伸                                                               | `low`    | `fast`         |
| 背景      | `fork-verifier`         | 非同步深度驗證；對使用者 Silent on Pass，結束時回終態信號給 `dola`            | `low`    | `fast`         |
| 輔助      | `primevue-assistant`    | PrimeVue 4 專家輔助                                                            | `low`    | `fast`         |

## Handoff 硬規則

- `dola-lite` 只做低成本 intake，不讀大型檔案、不直接改檔、不直接產出 HTML 或程式碼；需要正式路由時一律交給 `dola`。
- `dola` 是唯一主調度者。
- 請求依風險與範圍分 `fast`／`standard`／`governed` 三級（判準見 `dola/ROUTING-CONTRACT.md`）；`fast` 級且範圍明確有界時允許 inline 完成，不得為了走完分層圖製造多餘的 agent 交換。
- Layer 1 完成後一律回呼 `dola`。
- Layer 1 之間不得直接 handoff；唯一例外：`la-implementer → la-quality`（`a11y_mode: fix`）。
- `html-generator` 只做 HTML 任務分流：`demo-html-generator` 或 `project-html-extender`。
- 若路由到 `demo-html-generator` 且需求屬於後台管理型 demo，必須進一步載入 `admin-html-generator-kit`，並沿用其內建的合併公版規則與標準框架。
- 標案後台 demo 需求屬於 `dola` 快路徑（見 `dola-routing-table` spec），命中時派發須標記「必須載入 `admin-html-generator-kit`」；`demo-html-generator` 交付前須依 `tender-html-consistency-gate` spec 強制跑既有 QA Checklist 自檢，未通過時以 `needs-revision` 回呼，不得直接交付。
- `fork-verifier` 對使用者 Silent on Pass；結束時一律回呼 `dola`（通過回終態信號、發現問題回問題清單）。

## Design Control Packet

模糊需求、跨域任務、需要跨平台續接，或涉及設計判斷與實作交界時，應先建立 Design Control Packet。格式見 [dola/DESIGN-CONTROL-PACKET.md](./dola/DESIGN-CONTROL-PACKET.md)。

## 路由測試案例

路由修改、agent 新增或 HTML 流程異動時，應同步檢查 [dola/routing-test-cases.md](./dola/routing-test-cases.md)，避免標案後台 demo、既有專案延伸、Figma 審查與 a11y 任務被派錯。

## 回呼訊號

```text
status: pass | needs-revision | fail
artifact: <產出物名稱或路徑>
next-hint: <建議下一步>
```

`next-hint` 合法值：

```text
implement | design | quality | planning | fix-code | fix-design | done | ask-user | fork | verify_done
```

## 狀態處理

| 狀態             | 意義           | dola 行動        |
| ---------------- | -------------- | ---------------- |
| `pass`           | 完成且品質符合 | 前進到下一步     |
| `needs-revision` | 可修正問題     | 回到對應 agent   |
| `fail`           | 無法安全繼續   | 停止並通知使用者 |

同一 artifact 連續 `needs-revision` 達 2 次，觸發 [dola/REVISION-FUSE.md](./dola/REVISION-FUSE.md) 選單；`fail` 保留給使用者在選單中選擇放棄之後才觸發。

## 進階協作

`/collab` 的分工、審查、辯論流程見 [MULTI-AGENT-MODE.md](./MULTI-AGENT-MODE.md)。

`/collab` 是由 `dola` 啟動的進階協調模式，不視為 Layer 1 agent 之間的直接 handoff；所有 worker 交接必須透過 Driver 與 `.coord/` 完成。
