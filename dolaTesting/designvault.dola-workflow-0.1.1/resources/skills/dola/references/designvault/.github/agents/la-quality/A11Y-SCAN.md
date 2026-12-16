# la-quality A11y 選配執行

**Last Updated:** 2026-11-06

由 dola 傳入 context，quality 依參數立即執行，不再詢問。參數語意見 [.github/skills/a11y/UNIFIED-ENTRY.md](../../skills/a11y/UNIFIED-ENTRY.md)，context 格式見 [dola/A11Y-ENTRY.md](../dola/A11Y-ENTRY.md)。

有 `a11y_preview_url` 時掃描來源為 `both`，網址列舉、對應回原始碼與第三方問題歸類見 UNIFIED-ENTRY.md Step 2–3。

四種模式都帶 `--scope <a11y_scope>`，只掃 `a11y_scope_basis` 列為前台的範圍；報告檔頭與簽核結果寫明範圍。context 缺 `a11y_scope` 時回呼 dola 補問，不自行假設。

## 掃描模式（`a11y_mode: scan`）

```text
/a11y <a11y_target> --scope <a11y_scope> --standard <a11y_standard> --level <a11y_level> --mode S
→ 輸出 🔴🟡🟢✅ 決策導向報告，不簽核
→ 報告交 dola 轉交使用者；A11y 欄位填 n/a（scan 不簽核）
```

## 修復後驗證（`a11y_mode: fix`，implementer 完成後）

修復流程唯一的重掃由 quality 執行（UNIFIED-ENTRY.md Step 5），implementer 不自行重掃：

```text
重跑失敗項的靜態分析與 runtime 驗證（只做一次）
→ 同一次重掃內：capture --phase after → check → report --variants web,a4,full（UNIFIED-ENTRY.md Step 5）
→ 輸出修復前後差異
→ 回呼 dola：A11y = pass（無新增問題、無剩餘 High、check 結束碼 0）或 needs-revision（附剩餘與新增問題、缺修改後截圖的項目）
→ 回呼附對照報告路徑（<a11y_report_dir>/index.html）
```

`a11y_preview_url: none` 時跳過擷取，仍跑 `check` 與 `report`，visual 項目維持「無法擷取（無預覽環境）」並寫進回呼。

fix 模式不產出簽核；交付前檢查情境由 dola 接著派 `gate`。

## 回覆客戶提問（`a11y_mode: reply`）

```text
/a11y <a11y_target> --scope <a11y_scope> --mode Q --preview-url <a11y_preview_url>
→ 依 UNIFIED-ENTRY.md「[Q] 回覆客戶提問」：辨識圈選元素 → 實測 → capture --phase after → check → report
→ 不改任何專案檔、不簽核；A11y 欄位填 n/a
→ 回呼 dola 附回覆報告路徑（<a11y_report_dir>/index.html）與未達標項目
```

## 交付前簽核（`a11y_mode: gate`）

```text
/a11y <a11y_target> --scope <a11y_scope> --standard <a11y_standard> --level <a11y_level> --mode G
→ scan（同一輪已有上方修復後重掃結果時直接沿用，不再重掃）
→ review 四層（修復驗證／副作用／補充／人工）
→ 依 review/reports/decision-matrix.md 輸出 Allow／Block／Defer
→ 回呼 dola：Allow → pass；Defer → pass（附 Issue 與期限）；Block → fail（附阻擋項）
```

流程與完成條件見 [.github/skills/a11y/SKILL-DETAIL.md](../../skills/a11y/SKILL-DETAIL.md)；簽核判準只在 decision-matrix.md，本檔不重複。
