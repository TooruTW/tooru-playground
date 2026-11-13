# tailwind-arbitrary-values — 完整細節

**Last Updated:** 2026-07-31

本檔是四類分類定義的**唯一來源**（`e2e/_lib/registry.js` 的 `FACT_OWNERSHIP` 規則 `tailwind-arbitrary-class`）。其他文件必須引用本檔，不得複寫判斷條件——複寫會在 pre-commit 被 `validate-fact-ownership.js` 擋下。

核心原則：**先盤點、再分類、只修改可證明安全的項目；不以消滅所有 px 為目標。**

---

## 1. 四類分類定義

每個命中項目必須歸入恰好一類，並附判斷依據。

### A. 可安全替換成標準 utility

符合以下任一條件：

- 數值與專案目前 Tailwind 級距完全相等
- 已有等價、語意相同的專案 token 或 utility
- 替換前後產生的 CSS computed value 完全一致

範例：

```text
p-[16px]      -> p-4
gap-[24px]    -> gap-6
mt-[32px]     -> mt-8
w-[256px]     -> w-64
text-[14px]   -> text-sm      # 僅限專案 text-sm 確認為 14px
rounded-[8px] -> rounded-lg   # 僅限專案 rounded-lg 確認為 8px
```

字級、行高、圓角可能已被 theme 客製化，不得只依框架預設值推測，必須讀取專案實際設定。

### B. 建議建立共用 token

- 相同值在多個元件或頁面反覆出現
- 該值代表穩定的介面語意：Header 高度、Sidebar 寬度、內容最大寬度、表單高度、Modal 尺寸
- 專案已有可自然納入的 token 命名架構

Phase 1 只提出 token 名稱、用途、出現位置與建議設定方式。**Phase 2 不得自動新增這些 token**，除非使用者另行明確要求。

### C. 應保留 arbitrary value

- 1px hairline、分隔線或特殊 border
- 精確圖片、插圖、圖示或第三方元件尺寸
- 特殊陰影、`clip-path`、`mask`、grid template、`calc()`
- 與後端輸出、外部嵌入、地圖、圖表或 SDK 尺寸對齊
- 特殊 max-width 或內容欄寬
- 值來自 CSS variable 且已有清楚語意
- 單次使用且不存在合理標準 utility

### D. 需要人工確認

- 替換後尺寸不同，即使只差 1px
- 涉及 `absolute` / `fixed` / `sticky` 定位
- 可能影響文字折行、表格欄寬、彈窗、overflow 或 viewport 高度
- 依賴父層尺寸、transform、動畫或第三方元件
- 無法在目前環境中完成視覺驗證

禁止範例：

```text
w-[350px]   -X-> w-80       # 350px 與 320px 不相等
top-[13px]  -X-> top-3      # 13px 與 12px 不相等
text-[17px] -X-> text-base  # 可能改變字級、行高與折行
```

---

## 2. 開始前必須確認

先閱讀並遵守被稽核 repository 內的規範，包括但不限於 `README.md`、`AGENTS.md`、`CLAUDE.md`、`CONTRIBUTING.md`、該專案自己的規格文件、`package.json` 與 lint / test / typecheck / build 腳本。

接著確認：

1. package manager：npm、pnpm、yarn 或 bun
2. 前端框架與檔案類型：Vue、React、Nuxt、Next.js、HTML 等
3. Tailwind 設定機制與來源檔（見下方「設定來源判定」）
4. 專案是否已有 design token、CSS variables 或 theme 擴充
5. 專案是否具備 Storybook、Playwright、Cypress 或視覺回歸工具
6. 目前 Git working tree 狀態——**不得覆蓋使用者尚未提交的變更**

### 設定來源判定

依專案既有的設定機制判定，不依版本號假設：

| 專案採用的機制 | 讀取對象 |
| --- | --- |
| CSS-first 設定 | 該專案的 `@theme` theme variables |
| 設定檔式 | `tailwind.config.*` 的 theme extension |

不得因本任務升級 Tailwind、不得在兩種機制之間遷移（任一方向皆然）。

DesignVault 本身的技術棧版本號請現讀 `.agents/skills/designvault-constraints/SKILL.md` §1，本檔不複寫。

---

## 3. 掃描 pattern 與排除範圍

### 掃描目標

| 類別 | utility 前綴 |
| --- | --- |
| spacing | `p- px- py- pt- pr- pb- pl-`、`m- mx- my- mt- mr- mb- ml-`、`gap- gap-x- gap-y-`、`space-x- space-y-` |
| size | `w- h- size-`、`min-w- max-w- min-h- max-h-`、`basis- flex-` |
| typography | `text- leading- tracking- indent-` |
| position | `top- right- bottom- left- inset-`、`translate-x- translate-y-`、`z-` |
| effect | `rounded- shadow- border- ring- opacity- blur-`、`grid-cols- grid-rows-` |

### 排除範圍

`node_modules`、build output（`dist`、`build`、`.next`、`.nuxt`、`.output`）、`coverage`、cache 目錄、`vendor`、generated files、lock files，以及專案明確標記為 legacy 且不在本次範圍的資料夾。

### 掃描指令

```bash
rg -n --glob '!node_modules' --glob '!dist' --glob '!build' \
   --glob '!.next' --glob '!.nuxt' --glob '!.output' \
   --glob '!coverage' --glob '!vendor' --glob '!*.lock' \
   -e '\b(p|px|py|pt|pr|pb|pl|m|mx|my|mt|mr|mb|ml|gap|gap-x|gap-y)-\[[^]]+\]' \
   -e '\b(w|h|size|min-w|max-w|min-h|max-h|basis|flex)-\[[^]]+\]' \
   -e '\b(text|leading|tracking|indent)-\[[^]]+\]' \
   -e '\b(top|right|bottom|left|inset|translate-x|translate-y|z)-\[[^]]+\]' \
   -e '\b(rounded|shadow|border|ring|opacity|blur|grid-cols|grid-rows)-\[[^]]+\]' \
   <target>
```

`-n` 是必要的——報告需要行號。命中結果必須保留完整 class token 與其 variant 前綴（`md:`、`lg:`、`hover:`、`focus:`、`dark:`、`group-hover:` 等）。

**不得只用簡單的全域字串替換。** 同一個 `p-[16px]` 在不同檔案可能分屬 A 類與 D 類（例如其中一處在 `absolute` 容器內），逐項判斷是分類制度的前提。

---

## 4. 報告模板

寫入 `<target>/TAILWIND_ARBITRARY_VALUES_AUDIT.md`：

```markdown
# Tailwind Arbitrary Values 稽核報告

- 掃描日期：YYYY-MM-DD
- Branch / Commit：<branch> / <short-sha>
- Tailwind 設定機制與來源檔：<CSS-first @theme | tailwind.config.*>，<路徑>
- 執行模式：PHASE_1_AUDIT | PHASE_2_SAFE_FIX | FULL_SAFE_EXECUTION

## 掃描範圍

- 納入：<glob 或目錄清單>
- 排除：<排除清單>

## 統計

- 總命中數：N
- unique value 數：M

| utility 類型 | 命中數 |
| --- | --- |
| spacing / size / typography / position / effect | … |

| 分類 | 數量 |
| --- | --- |
| A 可安全替換 / B 建 token / C 保留 / D 人工確認 | … |

## 逐項判斷

| 分類 | 檔案:行號 | 原始 class | variant | 建議 | 判斷依據 |
| --- | --- | --- | --- | --- | --- |
| A | src/components/Card.vue:28 | p-[16px] | — | p-4 | computed value 完全相同 |
| B | src/layout/AppShell.vue:12 | h-[72px] | — | token: header-height | 跨 6 個檔案重複 |
| C | src/components/Chart.vue:44 | h-[calc(100vh-64px)] | — | 保留 | 依 viewport 計算 |
| D | src/pages/Home.vue:81 | top-[13px] | md: | 人工確認 | 牽涉 absolute 定位 |

## 重複值排行與 token 候選

| 值 | 出現次數 | 涉及檔案數 | 建議 token 名 | 用途 |
| --- | --- | --- | --- | --- |

## 風險與無法驗證項目

## Phase 2 建議修改範圍
```

只有分類代號而無判斷依據的項目，視為報告未完成，不得回報 Phase 1 通過。

---

## 5. Phase 2 批次策略

1. 依風險排序分批：完全相等的 spacing → size → typography → 其餘。每批獨立成一次可說明、可驗證的修改
2. 保留原本所有 variant：`md:p-[16px]` → `md:p-4`，不得丟掉 `md:`
3. 不改變 class 的條件邏輯
4. 維持完整、可被 Tailwind 靜態掃描的 class 名稱

### Tailwind class 偵測安全

Tailwind 掃描完整 class token。不得把 class 改造成無法靜態偵測的動態片段：

```js
// 不要這樣做
`bg-${color}-500`
```

目標 arbitrary value 若位於以變數拼接的 class 字串中，不修改該處，並在報告標示「無法保證 Tailwind 靜態偵測」。

### 不做的事

不修改 DOM 結構、元件 API、props、事件或資料流程；不順便整理 class 順序（除非專案已有 formatter 自動處理）；不新增抽象元件或共用 helper；不處理 B / C / D 類；不刪除必要的 arbitrary values；不做與本任務無關的重構。

---

## 6. 驗證流程

依 `package.json` 與該 repository 規範選擇實際存在的命令，不得假設所有專案都有相同腳本。每批修改後執行可用項目：

```text
lint    typecheck    test    build
```

缺少的腳本標示「不適用」，不得因此標記驗證失敗。

具備以下工具時必須使用：

- Storybook：檢查受影響元件 stories
- Playwright / Cypress：執行相關 UI / E2E 測試
- 視覺回歸工具：比較修改前後 screenshot

### 手動或瀏覽器視覺檢查範圍

至少涵蓋手機 / 平板 / 桌面三種 viewport；導覽列、Sidebar、卡片、表單、表格、Modal；有修改的 hover / focus / active 狀態；深色模式（若專案支援）；文字容易折行的頁面。

無法啟動專案、無法登入或缺少資料時，必須在報告與最終回覆寫明「**未完成視覺驗證**」，不得宣稱畫面完全一致。

---

## 7. 診斷式錯誤格式

### 無法讀取專案 Tailwind 設定

```text
問題：找不到可判讀的 Tailwind 設定來源，A 類判斷未執行。
可能原因：設定寫在未掃描的路徑；monorepo 的設定在 workspace 根；
          CSS-first 設定的 @theme 區塊位於未預期的檔案。
下一步：請指出設定來源檔路徑；在此之前所有項目降級為 C 或 D，
        報告標示「設定來源不可讀，A 類判斷未執行」。
```

### Git working tree 有未提交變更

```text
問題：即將進入會修改檔案的模式，但 working tree 有未提交變更。
可能原因：使用者正在進行中的工作；前次執行未收尾。
下一步：先告知變更清單並取得確認，或改跑 PHASE_1_AUDIT。
        不得覆蓋或捨棄未提交的變更。
```

### 無法啟動專案做視覺驗證

```text
問題：無法啟動 dev server 或缺少登入資料，視覺驗證未完成。
可能原因：缺環境變數；需要後端服務；需要測試帳號。
下一步：報告與最終回覆標示「未完成視覺驗證」並列出未覆蓋範圍。
        不得回報「畫面無變化」。
```

---

## 8. 最終回覆必附項目

1. 執行模式
2. 修改檔案清單
3. 替換總數與 unique class 數
4. 替換前後對照摘要
5. 保留 arbitrary values 的主要原因
6. token 候選清單（不自動實作）
7. lint / typecheck / test / build 結果
8. 視覺驗證範圍與結果
9. 尚需人工確認項目
10. Git diff 摘要

`PHASE_1_AUDIT` 模式下第 2 項為空、第 3 項為 0，並必須提供 Phase 2 建議修改範圍。

---

## 9. 可接受的最終結論

專案不需要達到「零 arbitrary values」。健康狀態為：

> 一般樣式使用一致級距；重要重複尺寸進入 design token；特殊且合理的精確值保留 arbitrary value，並且每一類都有可追溯的判斷依據。

---

## 10. 可選：hook 強制範本

本節是**使用者自行決定是否啟用**的加值項，不是本 skill 的執行前置。不啟用不影響任何驗收條件。

前述交付自檢是機率性的——執行者可以聲稱跑過而實際沒跑。若要確定性阻擋，在**目標專案**加一道檢查。

### 選項一：目標專案的 pre-commit

```bash
#!/bin/sh
# .githooks/pre-commit（或 .husky/pre-commit）
# 擋下新增的、疑似 A 類的 spacing arbitrary value。
HITS=$(git diff --cached -U0 -- '*.vue' '*.tsx' '*.jsx' '*.html' \
  | grep '^+' \
  | grep -oE '\b(p|px|py|m|mx|my|mt|mr|mb|ml|gap)-\[[0-9]+px\]' \
  | sort -u)

if [ -n "$HITS" ]; then
  echo "❌ 新增了 spacing arbitrary value："
  echo "$HITS"
  echo "若等於既有級距請改寫標準 utility；若屬 C/D 類，"
  echo "在 commit message 說明理由後以 --no-verify 略過。"
  exit 1
fi
```

### 選項二：編輯器 agent 的 PostToolUse hook

在目標專案的 `.claude/settings.json` 掛 `PostToolUse`，matcher 為 `Write|Edit`，指令對寫入內容跑同一組 grep，命中則回報而非阻擋。

### 已知限制

- 兩者都只能抓「像 A 類」的模式，無法判斷 computed value 是否真的相等——那需要讀取專案 Tailwind 設定，不是 grep 能做的
- 只看新增行，既有值不會被翻出來（那是 `PHASE_1_AUDIT` 的工作）
- 誤判時需要 `--no-verify`，因此規則刻意只涵蓋 spacing 這個最容易判定的類別
