# Dola 外部流程：A11y 路由

**Last Updated:** 2026-11-06

本檔只在 `dola` 偵測到 a11y 需求時讀取，只負責路由。選單、參數（範圍／標準／等級／模式）與報告格式只定義在 [.github/skills/a11y/UNIFIED-ENTRY.md](../../skills/a11y/UNIFIED-ENTRY.md)；參數未帶齊時，照該檔 Step 1b 的選單一次問完，另加一列「路徑/URL」。

**範圍題必問且排第一**：使用者沒明說「只有前台」或「前後台都要」時，第一題一律問範圍（建議「只有前台」），與其他缺項同一輪問完，不另開一輪。`front` 時派工前先依 UNIFIED-ENTRY.md 1d 列出前台辨識摘要，取得確認才派發。

**預覽網址與範圍題同一輪問**：`fix` 或 `reply`（路徑輸入）缺 `a11y_preview_url` 時，跟範圍題一起問，同時問選填的比較環境網址；推網址的方式見 UNIFIED-ENTRY.md 1e。使用者表明不給網址時照常派工，visual 項目由子代理標「無法擷取（無預覽環境）」。`reply` 另需客戶截圖與提問，缺少時同一輪補問。使用者要求代為啟動網站時，依 UNIFIED-ENTRY.md 1e 先說明副作用並取得確認才啟動。

**報告存放位置同一輪問**：`fix`、`reply` 缺 `a11y_report_dir` 時，跟範圍題與預覽網址一起問，並顯示建議路徑的完整內容（規則見 UNIFIED-ENTRY.md 1b「報告存放位置」）；未取得確認不得派工。這是 ROUTING-CONTRACT.md「輸出路徑」的 a11y 例外。

## 路由規則

| 模式 | `a11y_mode` | 路由 | 子代理執行 |
| --- | --- | --- | --- |
| [S] 只看問題 | `scan` | → `la-quality` | 輸出掃描報告，不簽核 |
| [F] 幫我修好 | `fix` | → `la-implementer` → `la-quality` | implementer 修改前擷取後修復、不重掃；quality 重掃一次，並產出修復對照報告 |
| [G] 交付前簽核 | `gate` | → `la-quality` | scan → review 四層 → Allow／Block／Defer 簽核 |
| [Q] 回覆客戶提問 | `reply` | → `la-quality` | 依客戶截圖實測並產出提問回覆對照；不改檔、不簽核 |

- 交付前檢查（`/opsx:apply` 後、`/opsx:archive` 前，或 pre-release）一律用 `gate`；使用者只說「檢查無障礙」且處於交付前檢查情境時，也用 `gate`
- `fix` 完成後若處於交付前檢查情境，接著派 `gate`；gate 沿用 quality 的重掃結果，不再重掃
- gate 回 Block 時回到 `fix`（或 `/opsx:apply`），修完再跑一次 `gate`

**子代理收到的 context 格式**：

```text
a11y_enabled: on
a11y_scope: front | all
a11y_scope_basis: <front 時的判斷依據與已排除清單摘要>
a11y_standard: tw | wcag | all
a11y_level: A | AA | AAA
a11y_mode: scan | fix | gate | reply
a11y_target: <路徑 or URL>
a11y_preview_url: <預覽環境 base URL；fix／reply 用，使用者不給時填 none>
a11y_before_url: <選填，修改前畫面的比較環境 base URL>
a11y_report_dir: <對照報告目錄，fix／reply 用，必須經使用者確認，見 UNIFIED-ENTRY.md 1b「報告存放位置」>
```

未指定時 `a11y_standard: tw`、`a11y_level: AA`。`a11y_scope` 沒有靜默預設，必須經使用者確認；確認後子代理不得擴大範圍。

## A11y 預設值

| 開發階段 | a11y 預設 |
| --- | --- |
| spike | off |
| feature dev | off |
| 交付前檢查（`/opsx:apply` 後、`/opsx:archive` 前，或 pre-release） | on，`a11y_mode: gate`，不可關閉 |

spike 與 feature dev 可由使用者覆蓋：「這次要做 a11y」→ on，「這次跳過 a11y」→ off。
