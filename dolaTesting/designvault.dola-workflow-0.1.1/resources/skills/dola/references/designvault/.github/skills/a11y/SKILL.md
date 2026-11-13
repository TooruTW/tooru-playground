---
name: a11y
description: 無障礙檢驗統一入口：依網站無障礙規範 115.05（數位發展部，依 WCAG 2.2）加台灣驗收慣例 TW-01～TW-06 掃描、修復，並以 gate 模式完成四層審查與 Allow／Block／Defer 簽核。/opsx:apply 後、/opsx:archive 前的交付前檢查必用 gate 模式；檢查或修復 UI 變更的無障礙問題時也使用。
license: MIT
metadata:
  author: Anonymous
  version: "1.1"
---

# a11y

**Last Updated:** 2026-11-06

無障礙檢驗的唯一使用者入口，串接 scan、review 與簽核決策。

## 何時用

- `/opsx:apply` 後、`/opsx:archive` 前的交付前檢查（gate 模式）
- 只想看某個路徑或 URL 的無障礙問題（scan 模式）
- 要修好本機專案的無障礙問題，並產出修改前後對照報告（fix 模式）
- 客戶圈選截圖提問，要實測後出回覆對照（reply 模式）

## 快速判斷

- 入口：`/a11y <專案路徑 or URL>`；選單、參數、報告格式與修復批次只定義在 `UNIFIED-ENTRY.md`
- 預設：`--standard tw`、`--level AA`；範圍（`--scope front|all`）每次先確認，建議只有前台
- 規則唯一真相：`scan/references/tw-accessibility-115.05.json`

## 輸入契約

- target: string，required，本機專案路徑或 URL
- report_dir: string，fix／reply 必填，每次先問使用者存放位置（建議顯示完整預設路徑），確認前不產製報告；規則見 `UNIFIED-ENTRY.md` 1b
- scope: enum(front / all)，required，每次確認（建議 front：送檢通常只送前台）；front 時依 `UNIFIED-ENTRY.md` 1d 辨識前台並排除後台
- standard: enum(tw / wcag / all)，optional，預設 tw；語意見 `UNIFIED-ENTRY.md`
- level: enum(A / AA / AAA)，optional，預設 AA；只過濾報告範圍，`tw`、`wcag` 皆適用
- mode: enum(S / F / G / Q)，optional；對應 `a11y_mode: scan / fix / gate / reply`
- preview_url: string，F／Q 需要，預覽環境 base URL；不提供時 visual 項目標「無法擷取（無預覽環境）」
- before_url: string，optional，修改前畫面的比較環境（例如客戶測試機）

## 輸出契約

- scan／fix：決策導向報告（fix 另附重掃差異），不產出簽核
- fix／reply：修復對照報告（`output/a11y/` 下，fix 三種版本、reply 一份），格式見 `UNIFIED-ENTRY.md`「修復對照報告」
- gate：掃描報告 + 四層審查報告 + 簽核決策（Allow／Block／Defer 三者之一）
- 降級行為：瀏覽器環境不可用時，🌐 項目 SHALL 標記「無法判定（環境不足）」，不得判定通過

## 驗收條件

- 0/1：gate 模式是否跑完 scan → review → 簽核，而非只輸出報告就結束
- 0/1：🌐 項目在無瀏覽器環境下是否標記為「無法判定」而非直接通過
- 0/1：報告每一項是否先列台灣檢測碼、再列 WCAG 成功準則編號
- 0/1：開始掃描前是否已確認範圍；`front` 時報告是否列出判斷依據，且未包含被排除的後台檔案
- 0/1：fix／reply 的 visual 項目是否皆有前後截圖，缺者標「無法判定」而非通過；reply 是否未改任何專案檔
- 0/1：fix 動手前是否讀專案規則、列出會執行的指令與會重新產生的檔案，且提案已對照原始碼；代為啟動網站前是否說明副作用
- 0/1：路徑加預覽網址時是否合併掃描渲染結果與原始碼，第三方問題是否另列而非混入 High／Medium／Low

## 詳細說明

- 選單、參數、報告格式、修復批次、修復對照報告：`UNIFIED-ENTRY.md`
- gate 流程、環境依賴、完成條件：`SKILL-DETAIL.md`
