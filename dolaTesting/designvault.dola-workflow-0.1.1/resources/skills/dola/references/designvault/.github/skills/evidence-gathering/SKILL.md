---
name: evidence-gathering
description: 單輪、有界的證據蒐集：蒐集前先定 scope 與 stop_condition，跑完一輪就停；查不到就標記為 assumption/unknown 並回報，不換關鍵字繼續追查，也不做跨輪迭代。在規劃、設計審查、既有專案延伸、OpenSpec 提案，或任何決策前需要一次有界探索時使用；不適用於持續換關鍵字追查到每個決策都有引用的開放式研究。
caller: dola
license: MIT
metadata:
  author: design-team
  version: "1.0"
---
# evidence-gathering

受控證據蒐集流程：Search → Distill → Verify → Artifact。

## 何時用

- OpenSpec propose 前需要確認既有規則或影響範圍
- 舊案延伸前需要找相似頁面、元件或 design.md
- 設計審查前需要確認 design token、pitfall 或既有模式
- 使用者允許 `evidence-mode: discover`

## 輸入契約

- `question`: 要回答的具體問題
- `scope`: 允許查找的 repo 路徑、文件、URL 或 artifact
- `evidence_mode`: `provided | discover`
- `stop_condition`: 何時停止搜尋

## 輸出契約

- `facts`: 已確認事實
- `assumptions`: 可前進但未確認的假設
- `unknowns`: 找不到或無法判斷的缺口
- `sources`: 實際查過的檔案、URL 或 artifact
- `recommendation`: 唯一下一步

## 執行步驟

1. 確認 evidence mode。
2. `provided` 只讀使用者提供的 evidence。
3. `discover` 只做一輪 bounded discovery，並記錄 scope。
4. 萃取 facts，不把 inference 當 fact。
5. 找不到資料時標記 `no-evidence-found`，不得自行補完。
6. 產出可被 Design Control Packet 或 OpenSpec 使用的摘要。

## 驗收條件

- 0/1：是否遵守 evidence mode
- 0/1：是否列出 sources
- 0/1：是否區分 Fact / Assumption / Unknown
- 0/1：是否沒有超出 scope 搜尋
