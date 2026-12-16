---
name: openspec-compliance-check
description: 檢查實作、文件或流程變更是否符合 OpenSpec proposal、design 與 tasks 的約定。在 openspec apply 後、archive 前，或需要將實作與已接受規格比對時使用。
caller: la-quality
license: MIT
metadata:
  author: design-team
  version: "1.0"
---
# openspec-compliance-check

OpenSpec 合規檢查入口，用來確認實作是否符合已接受的 proposal、design 與 tasks。

## 何時用

- `/opsx:apply` 完成後
- `/opsx:archive` 前
- 實作與規格可能不一致時
- 要確認 agent 沒有超出已核准範圍時

## 輸入契約

- `change_id`: OpenSpec change id
- `spec_paths`: proposal / design / tasks 路徑
- `changed_files`: 實際修改檔案或 diff 摘要
- `artifact`: 實作結果、測試結果或報告

## 輸出契約

- `scope_match`: pass | needs-revision | fail
- `task_completion`: pass | needs-revision | fail
- `design_alignment`: pass | needs-revision | fail | n/a
- `out_of_scope_changes`: 清單，無則寫 none
- `missing_evidence`: 清單，無則寫 none
- `next_step`: done | fix-code | fix-design | ask-user | archive

## 執行步驟

1. 讀 proposal / design / tasks。
2. 對照 changed files 與 artifact。
3. 標記完成、未完成、超範圍與缺證據項。
4. 有 high-risk out-of-scope change 時為 fail。
5. 只缺小項或證據不足時為 needs-revision。

## 驗收條件

- 0/1：是否對照 proposal / design / tasks
- 0/1：是否列出 out-of-scope changes
- 0/1：是否標示 missing evidence
- 0/1：是否只根據 evidence 做結論
