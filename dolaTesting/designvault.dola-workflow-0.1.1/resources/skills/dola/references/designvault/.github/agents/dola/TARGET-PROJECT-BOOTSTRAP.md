# Dola 外部流程：目標專案 OpenSpec 骨架偵測與初始化

本檔只在 `dola` 派工目標是「非 DesignVault 本體的專案目錄」時讀取。屬於派工前置檢查，在 [ROUTING-CONTRACT.md](./ROUTING-CONTRACT.md) 快路徑路由表比對之前執行。

## 適用範圍

- 只適用於派工目標目錄不是 DesignVault 本體時。
- 與 `openspec-*`/`opsx-*` 系列 skill 的本體限定規則（見 [AI-MANIFEST.md 第 8 節](../../AI-MANIFEST.md#8-跨專案部署範圍)）是不同能力：本檔只管「建立空骨架」，不管理該專案的 proposal/design/tasks 撰寫或 apply/archive。骨架建立完成後，那組限定規則不因此解除。

## 檢查順序

1. **目標是否為本體**：目標目錄若是 DesignVault 本體，跳過本檔全部步驟，直接進入 `ROUTING-CONTRACT.md` 既有流程。
2. **骨架是否存在**：檢查目標目錄的 `openspec/config.yaml` 是否存在。
   - 存在：跳過初始化，直接進入既有派工流程。
   - 不存在：進入步驟 3。
3. **git repo 前置條件**：檢查目標目錄是否已是 git repo（比照 [SETUP-FOR-OTHER-PROJECTS.md 第 1 節](../SETUP-FOR-OTHER-PROJECTS.md#1-目標目錄必須是-git-repo)既有措辭）。
   - 尚非 git repo：**阻塞**，回報缺口並提示使用者先 `git init`（或等效動作），不得靜默略過、不得詢問是否要初始化骨架——git repo 是前提，不是選擇題。
   - 已是 git repo：進入步驟 4。
4. **使用者確認**：向使用者呈現同意／不同意二選一，明確說明「不同意時任務仍會照舊繼續，不受影響」。停止等待明確回覆，**不得未經同意直接安裝**。

## 使用者確認提示（範例）

```text
偵測到這個專案還沒有 OpenSpec 骨架。

要現在初始化嗎？（只建立空的 openspec/changes、openspec/specs 目錄，
不會自動產生任何 change 內容）

[1] 同意，現在初始化
[2] 不同意，維持現狀繼續

不同意也不影響這次任務，會照原本方式繼續進行。
```

## 回覆後動作

| 使用者回覆 | `dola` 動作 |
| --- | --- |
| 同意 | 於目標目錄執行一次性 OpenSpec 初始化，建立 `openspec/changes`、`openspec/specs`；完成後在回報訊息中提醒「骨架已建立，但此專案的變更仍由該專案自己的使用者或 AI 管理，`openspec-*`/`opsx-*` 系列 skill 不會在此專案觸發」 |
| 不同意 | 不建立骨架；依 [ROUTING-CONTRACT.md「降級規則」](./ROUTING-CONTRACT.md#降級規則)（沒有 OpenSpec 時，以使用者需求、現有設計稿與已落地變更為依據）繼續原本派工，不中止任務 |

## 明確不做的事

- 不會在骨架初始化中自動建立、填寫或送出任何 `openspec/changes/*` 底下的 proposal、design、tasks 內容。
- 不會因為骨架已建立，就允許 `openspec-*`/`opsx-*` 系列 skill 在該目標專案觸發——那組限定規則的邊界不變。
- 同一次任務內，骨架偵測結果（已存在／已初始化／使用者拒絕）沿用，不重複詢問；目標目錄改變時才重新檢查。
