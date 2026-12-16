# Dola Callback Matrix

本檔只在 dola 收到任何 Layer 1 agent 回呼時讀取。

---

## 標準回呼處理（status × next-hint）

| status           | next-hint    | dola 行動                                  |
| ---------------- | ------------ | ------------------------------------------ |
| `pass`           | `implement`  | 直接派發 `la-implementer`                  |
| `pass`           | `quality`    | 直接派發 `la-quality`（`mode: fast-gate`） |
| `pass`           | `fork`       | 啟動 `fork-verifier`（背景）；記為待回報 worker，終態信號到達前不得 `done` |
| `pass`           | `done`       | 告知使用者流程完成                         |
| `pass`           | `ask-user`   | 詢問使用者確認後進下一步                   |
| `needs-revision` | `fix-code`   | 退回 `la-implementer`                      |
| `needs-revision` | `fix-design` | 退回 `la-design`                           |
| `needs-revision` | `ask-user`   | 問使用者決定                               |
| `fail`           | 任意         | 告知使用者，停止流程                       |

---

## la-quality 快速門回呼處理（`mode: fast-gate`）

| 快速門輸出        | status           | dola 行動                                                                                                  |
| ----------------- | ---------------- | ---------------------------------------------------------------------------------------------------------- |
| `✅ PASS`         | `pass`           | 依上表 next-hint 處理（`fork` 才啟動 `fork-verifier`）                                                     |
| `❌ FAIL`         | `fail`           | 告知使用者，停止流程，不啟動 `fork-verifier`                                                               |
| `⚠️ INCOMPLETE`   | `needs-revision` | 視為未通過，不當作 done、不啟動 `fork-verifier`；告知使用者尚未檢查的類別，問是否重跑快速門或改派 `mode: code` |

---

## html-generator 回呼處理（`source: html-generator`）

| html 回呼結果               | dola 行動                                                        |
| --------------------------- | ---------------------------------------------------------------- |
| `status: pass`              | 直接告知使用者已完成，**不派發 `la-quality`、不做任何審核或驗證** |
| `status: needs-revision`    | 詢問使用者缺口或退回補充需求                                     |
| `status: fail`，含 `reason` | 告知使用者「HTML 生成失敗：[reason]」，停止流程                  |

---

## fork-verifier 回呼處理（`source: verifier`）

| verifier 回呼 | dola 行動 |
| --- | --- |
| `status: pass`、`next-hint: verify_done`、`source: verifier` | 記錄該 change-id 的 verifier 已完成；不轉述使用者；所有已派發 worker 皆已回報後才可 `done` |
| `status: needs-revision`、`source: verifier` | 告知使用者「背景驗證發現問題（change-id: \<id\>）」，退回 `la-implementer`；此回呼同為終態信號 |
| 未收到終態信號 | 視為尚未完成，不得 `done`，繼續等待；不得把「沒有訊號」解讀為通過 |
| 未收到 `fork_started` | 警告使用者「verifier 啟動異常，建議手動執行 la-quality」 |

> 若 `fork` 呼叫的回傳中沒有 `fork_started`，dola 輸出啟動異常警告。

> verifier 對使用者維持 Silent on Pass，但每次啟動必有一個終態信號回到 dola；靜默不等於完成。session 中斷後續接、無法確定 verifier 是否已完成時，以 `output/validation-history/*-<change-id>.json` 是否存在判定：存在則讀取結果，不存在則視為未完成並重新啟動。

> 平台無法讓 dola 等待背景 worker 回報時，改以 `execution: inline-fallback` 同步執行 verifier，不得背景啟動後直接 `done`。判準見 [ROUTING-CONTRACT.md](./ROUTING-CONTRACT.md)「並行派發與終態判定」。

> 若回呼未使用結構化格式（自然語言），dola 退回解析模式並要求 agent 補送結構化訊號。
