<!-- 完整詳細流程 — 由 SKILL.md 按需載入 -->

# a11y-scan 詳細流程

**Last Updated:** 2026-11-06

`--standard`、`--level`、嚴重度與報告格式的語意只定義在 [../UNIFIED-ENTRY.md](../UNIFIED-ENTRY.md)，本檔只寫掃描怎麼做。規則條數、等級與檢測碼以 [references/tw-accessibility-115.05.json](./references/tw-accessibility-115.05.json) 為準，逐條檢查要點見 [references/checklist.md](./references/checklist.md)。

## 本 Skill 不適用於

螢幕閱讀器實際朗讀、跨頁面導覽一致性（3.2.3/3.2.4）、影片字幕與音訊描述品質、非 Web 技術、認知層面主觀判斷。

## 修復類型與嚴重度

修復類型（🔧／🎨／🏗️／📝）定義見 [../UNIFIED-ENTRY.md](../UNIFIED-ENTRY.md) Step 4；嚴重度四級（🔴 High／🟡 Medium／🟢 Low／✅ Pass）的判定依據見 [../review/reports/decision-matrix.md](../review/reports/decision-matrix.md)「優先度定義」。

## Step 1：確認範圍

| 呼叫 | 標準範圍 |
|------|---------|
| `/a11y <path>` | `tw`（預設）：115.05 成功準則＋台灣 C/E 碼＋ TW-01～TW-06 |
| `/a11y <path> --standard wcag` | 只跑 WCAG 2.2 成功準則，跳過 TW-01～TW-06 |
| `/a11y <path> --criteria <ids>` | 只查指定成功準則 |
| `/a11y <path> --level A` | 只報 A 等級（預設 AA 報 A＋AA） |

自然語言描述掃描目標時，提取關鍵詞用 Glob 搜尋，列出結果請使用者確認後繼續。

## Step 2：載入參考資源

| 場景 | 檔案 |
|------|------|
| 基線必讀 | `references/checklist.md`，但只讀與本次 `standard`、`level`、`criteria` 對應的條目，不必每次通讀整份 |
| 台灣檢測碼對照 | `references/tw-accessibility-115.05.json` 的 `successCriteria[].checkCodes`／`auditCodes`，只取命中的成功準則 |
| 複雜互動元件或台灣定位點 | `references/patterns.md` |
| 1.4.3 / 1.4.11 對比度 | `references/contrast.md` |

若使用者明確指定 `criteria`，優先只讀對應準則段落；未指定 `criteria` 或需要產出完整報告時，才擴大讀取完整清單。

錯誤處理：無匹配檔案 → 回報結束；CSS 入口未找到 → 對比度標 🟡 警告。

## Step 3a：靜態分析

依 `--standard` 決定掃描範圍：

- `tw`（預設，`all` 同義）：依 `--level` 篩選的 WCAG 2.2 成功準則（四原則依序）→ TW-01～TW-06
- `wcag`：只執行 WCAG 2.2 成功準則，跳過 TW-01～TW-06

對每條準則產出初判：
- **純靜態可判定**：直接判定（✅/🔴/🟡）
- **混合**：靜態初判 + `⚠️ 需 runtime 確認`

3a 完成條件：必須逐一輸出每條準則的判定結果，僅讀取原始碼不算完成。

**特別強化**：1.4.11 Hover/Focus 對比度、2.4.11 焦點未被遮蔽、4.1.2 ARIA 狀態屬性、TW-03 3 次 Tab 驗證、3.3.8 密碼 autocomplete。

**靜態色彩對比分析（1.4.3/1.4.11）**：
1. 讀取 CSS 入口建立 CSS 變數 → 色碼對應表（含 oklch 轉換、var() 鏈解析）
2. 掃描 Tailwind class 與 inline style，解析前景/背景色
3. 計算對比度，不足標 🔴；偽類（:hover/:focus）亦同步分析
4. 無法靜態解析（動態 JS、繼承不完整、半透明、Bootstrap utility class）→ 標 `⚠️ 需 runtime 確認`，**禁止標為通過**

> 色彩對比最終判定必須透過 runtime computed style。無瀏覽器環境時輸出「⚠️ 無法判定（環境不足：缺少 computed style）」。

## Step 3b：Runtime 驗證（必須執行，3a 完成後立刻執行）

**偵測開發伺服器 URL 優先順序**：
1. package.json scripts（`--port`/`-p`/`PORT=`）
2. `.env.local` → `.env.development` → `.env` 中的 PORT
3. 框架設定檔（`next.config.*`/`vite.config.*`/`nuxt.config.*`/`angular.json`）
4. 框架預設值（Next.js/CRA/Nuxt → 3000；Vite → 5173；Angular → 4200）

啟動失敗時嘗試 `npm run dev`，仍失敗則全部 runtime 項目標註「僅靜態分析，開發伺服器未啟動」。

**Runtime 批次檢查表**（成功連線後，讀取 `references/playwright.md`）：

| 批次 | 涵蓋準則 | 操作 | 適用 standard |
|------|---------|------|--------------|
| axe-core 全頁掃描 | 通用 | CDN 注入 + `axe.run()`（需 ≥4.8） | tw / wcag |
| 對比度驗證 🌐 | 1.4.3, 1.4.11 | `getComputedStyle()` 批次取色；**禁止僅靜態判定通過** | tw / wcag |
| Tab 序列與焦點 | 2.1.2, 2.4.3, 2.4.7, 2.4.11 | 連續 Tab + 截圖 | tw / wcag |
| Reflow 測試 | 1.4.10 | `resize(320)` + 截圖 | tw / wcag |
| 無障礙樹快照 | 2.5.3, 4.1.2, 4.1.3, 2.4.4 | `browser_snapshot` | tw / wcag |
| 目標大小 | 2.5.8 | `getBoundingClientRect()` | tw / wcag |
| Skip Link 目標驗證 🌐 | 2.4.1 | 確認 href 目標為 `<main>`/`<article>`/`tabindex="-1"` | tw / wcag |
| ARIA 屬性值驗證 🌐 | 4.1.2 | axe `aria-valid-attr-value` + `aria-allowed-attr` | tw / wcag |
| 台灣定位點 | TW-01, TW-02 | Tab 至定位點 + 截圖 | tw |
| 台灣 3-Tab 導覽 | TW-03 | 連續 Tab 計次至網站導覽 | tw |

**ARIA 屬性值常見錯誤**（axe-core ≥4.8 驗證，歸 SC 4.1.2；4.1.1 已於 WCAG 2.2 刪除）：
- `aria-current=page` → 缺引號，應為 `aria-current="page"`
- `aria-expanded=true` → 缺引號，應為 `aria-expanded="true"`
- `aria-expanded="maybe"` → 非合法 token，合法值為 true/false/undefined

**合併結果**：
- 靜態 `⚠️` + runtime ✅ → 最終 ✅
- 靜態 `⚠️` + runtime 🔴 → 最終 🔴
- 色彩 `⚠️ 無法判定` → 維持「無法判定」，不算通過也不算失敗

## Step 4：報告

格式、嚴重度與區塊順序見 [../UNIFIED-ENTRY.md](../UNIFIED-ENTRY.md) Step 3：每項先列台灣檢測碼再列成功準則，TW-01～TW-06 另列「驗收慣例（非 115.05 條文）」區塊。`--standard wcag` 每條失敗另加 **影響**、**驗證方式**、**修復風險** 欄位。

## Step 5：修復

### 5a. 專案架構探索（修復前，同一次審計只做一次）

1. 技術棧偵測（`package.json`）：框架、CSS 方案、元件庫
2. 設計系統探索：token 定義位置（`tailwind.config.*`、`:root` CSS 變數、SCSS 變數、theme 檔案）
3. 對每項修復 Grep 現有處理方式

> 修復必須是專案既有架構的自然延伸，用框架原生 API，找不到時參考 `references/patterns.md`。

### 5b. 修復執行

修復批次（🔧／🎨／🏗️／📝）只定義在 [../UNIFIED-ENTRY.md](../UNIFIED-ENTRY.md) Step 4。TW-01／TW-02 定位點與 Access Key 一律交 `a11y-landmarks` 注入，id 與放置位置以該 skill 為準；TW-03 網站導覽頁、TW-06 無障礙說明頁範本見 `references/patterns.md` §13。

### 5c. 修復品質審查（修復後必做）

逐一審查：根因優先（改定義層非消費端）、抽象層一致（透過設計 token/CSS 變數引入）、框架原生優先、跨狀態有效（所有 viewport/互動狀態/斷點）、全域完整（Grep 全專案確認同類問題均已處理）。

若有 🎨 修復被執行，輸出視覺變更摘要表格。

## Step 6：修復後再驗證

只做一次，規則見 [../UNIFIED-ENTRY.md](../UNIFIED-ENTRY.md) Step 5：重跑失敗項的 Step 3a 與 3b，產出差異表格（修復前 → 修復後 → 驗證方式），發現回歸立即通知並暫停。使用者要求完整重掃時重新執行 Step 1–4。

## 收尾：清理截圖

1. Glob 搜尋 `a11y-*.png` 與 `page-*.png`
2. 列出檔案清單與總數量，詢問使用者是否刪除
3. 使用者同意後才刪除，不可自動刪除

## 仍需人工驗證

螢幕閱讀器朗讀（NVDA+Firefox/VoiceOver+Safari）、跨頁一致性（3.2.3/3.2.4）、影片字幕/音訊描述（1.2.x）、認知層面。

## 搭配工具

| 工具 | 用途 |
|------|------|
| Freego | 台灣官方機器檢測（申請標章必用，僅 Windows） |
| axe DevTools | 瀏覽器擴充自動偵測 |
| NVDA + Firefox | 螢幕閱讀器（台灣審查必用） |
| VoiceOver + Safari | macOS 螢幕閱讀器 |
| jest-axe | CI 整合 |
| eslint-plugin-jsx-a11y | 開發時即時 linting |
