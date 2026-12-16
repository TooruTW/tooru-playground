# a11y-website-audit — 網站無障礙快速掃描 Skill

## 快速開始

本 skill 不發佈到 npm，也不複製到其他專案；一律從 DesignVault 執行（先在本資料夾 `npm install`，首次使用另跑 `npx playwright install chromium`）。

```bash
AUDIT=<DesignVault>/.github/skills/a11y-website-audit/bin/a11y-website-audit.js
node $AUDIT https://example.gov.tw
```

### 指定標準範圍

```bash
# 115.05 自動檢測（預設）：axe WCAG 規則＋台灣檢測碼自建檢查＋驗收慣例
node $AUDIT <URL> --standard tw

# 只跑 axe-core WCAG 規則
node $AUDIT <URL> --standard wcag

# 只跑驗收慣例（ZH，非 115.05 條文）
node $AUDIT <URL> --standard zh

# all 是 tw 的相容別名
node $AUDIT <URL> --standard all
```

### 指定等級（所有 standard 都生效）

```bash
node $AUDIT <URL> --level A     # 只檢 A 級
node $AUDIT <URL> --level AA    # A＋AA（預設）
node $AUDIT <URL> --level AAA   # A＋AA＋AAA
```

`--level` 同時決定三件事：axe 的 `runOnly` tag（A＝`wcag2a`、`wcag21a`；AA 再加 `wcag2aa`、`wcag21aa`、`wcag22aa`；AAA 再加 `wcag2aaa`）、要跑哪些 C 碼自建檢查、人工稽核清單列哪些 E 碼。axe 的 best-practice 規則不列入，唯一例外是對應到 C 碼的 `heading-order`、`scope-attr-valid`。

不支援 `--criteria`（只掃單一成功準則）；需要時請改用 `--format json` 再自行篩選。

### 輸出與其他選項

```bash
node $AUDIT <URL> --format json
node $AUDIT <URL> --output report.md
node $AUDIT <URL> --checkpoint --operator "你的名字"   # 存到 openspec/checkpoints/
node $AUDIT <URL> --skip-images                          # 載入前攔截圖片請求
node $AUDIT <URL> --wait-for-selector "#main-content"
node $AUDIT https://localhost:44351 --ignore-https-errors   # 略過憑證錯誤
```

`--ignore-https-errors`（預設關）會略過 HTTPS 憑證檢查，**僅限信任的開發環境**（如本機自簽憑證），不要用在正式網站。未加旗標且憑證不受信任時，會失敗並提示此旗標。

## 檢查內容

規則唯一真相是 `.github/skills/a11y/scan/references/tw-accessibility-115.05.json`（數位發展部《網站無障礙規範》115 年 5 月版，依 WCAG 2.2；87 條成功準則，4.1.1 已刪除；28 個軟體檢測碼 C、216 個人工稽核評量碼 E）。條數一律以該檔為準，本文件不寫死。

### 1. axe-core WCAG 規則（`tw`、`wcag`）

- 使用本機 `axe-core` 套件（4.14），以 `page.addScriptTag({ content })` 注入，不依賴 CDN。
- 依 `--level` 篩 WCAG tag；實際執行條數見報告「執行的自動檢查規則」。
- 結果依 `scan/rules/tw-check-code-axe-map.json` 標上台灣檢測碼，例如 `image-alt` → `HM1110100C`、`label` → `HM1130104C`、`frame-title` → `HM1410201C`。對不到 C 碼時只列 WCAG 編號（例如 `color-contrast` → WCAG 1.4.3）。

### 2. 115.05 自建檢查（`tw`）

axe 沒有涵蓋的 C 碼由本 skill 自建檢查（對應表的 `custom`）：

| 檢測碼 | 等級 | 檢查 |
|---|---|---|
| HM1110106C | A | `alt=""` 的圖片不得有 title |
| HM1130103C | A | `<optgroup>` 需有 label |
| HM1130104C | A | 補 axe：欄位只有 placeholder、沒有 `<label>`／title |
| HM1130105C | A | `<fieldset>` 需有 `<legend>` |
| HM1240400C | A | 毗鄰且同目標的圖片連結與文字連結重複 |
| ME1320200C | A | Office 下載檔需另有開放格式（ODF/PDF） |
| CS2140401C | AA | font-size 不得用 px/pt 等絕對單位 |
| CS3140802C | AAA | 樣式表需指定 line-height |
| HM3240900C | AAA | 連結需有 title |
| HM3241000C | AAA | 頁面需有標題元素 |

無法可靠自動化的 C 碼（對應表的 `unmapped`，如 HM1110103C 字符圖案、HM1130200C 文字方向）列在報告的人工稽核區。

### 3. 驗收慣例 ZH-01～ZH-06、ZH-11（`tw`、`zh`）

DesignVault 的繁體中文驗收慣例，**不是 115.05 條文**，報告獨立分區、不影響合規判定：行長行高（人工）、中文句中半形標點（排除網址、數字、程式碼）、驗證碼替代方案、日期／金額格式提示、文字放大、螢幕閱讀器基本相容性（認得 `<label for>`、排除 hidden 欄位與有文字的按鈕）。

ZH-11 互動元件語意與 CSP 相容：偵測 `javascript:` 網址、行內事件屬性、`<a href>` 加 `role="button"`、`href="#"` 充當按鈕。只看實際輸出的 DOM，被 Razor 註解掉的程式碼不會被報；原始碼搜尋與修飾鍵點擊等人工驗收見 [interaction-csp.md](../a11y/review/checklist/interaction-csp.md)。

### 4. 人工稽核項目（`tw`）

依 `--level` 列出需人工稽核的成功準則與 E 碼；頁面沒有影音、表單或非文字內容時略過對應準則。報告只列準則摘要與評量碼編號，訊息全文見規則檔。

## 輸出範例

### Markdown（節錄）

```text
# 無障礙審查報告 — 網站無障礙規範 115.05

**檢測依據**：數位發展部《網站無障礙規範》115.05 版（依 WCAG 2.2）
**檢測等級**：AA（含 A）
**axe-core**：4.14.0

### 🔴 High（必須修復）
**HM1110100C｜WCAG 1.1.1 — Images must have alternative text**
- 檢測規則：axe-core `image-alt`
- 115.05 檢測碼：HM1110100C：圖片<img>組件需有替代文字(alt)屬性

**WCAG 1.4.3 — Elements must meet minimum color contrast ratio thresholds**
- 檢測規則：axe-core `color-contrast`
```

完整範例見 `examples/sample-audit.md`。

### JSON 結構

```json
{
  "wcagLevel": "AA",
  "standard": "tw",
  "axeVersion": "4.14.0",
  "compliant": false,
  "violations": [
    { "id": "HM1110100C", "source": "axe", "checkCodes": ["HM1110100C"], "wcag": "1.1.1",
      "rule": "image-alt", "severity": "High", "affectedCount": 1, "unit": "elements",
      "totalNodes": 1,
      "nodes": [ { "target": "img", "html": "<img src=\"x.png\">", "summary": "Fix any of the following: ..." } ] }
  ],
  "conventionChecks": [],
  "manualAudit": { "level": "AA", "totalCriteria": 50, "totalAuditCodes": 152, "criteria": [] },
  "failedSources": [],
  "statistics": {
    "total": 10, "conventions": 2, "rulesRun": 27,
    "bySeverity": { "High": 3, "Medium": 5, "Low": 2, "Pass": 17 },
    "bySource": { "axe": 4, "tw": 6, "zh": 2 }
  }
}
```

`total` 是違規「規則」數，不是檢查項數；檢查項數看 `rulesRun`。

#### 受影響元素位置（`nodes`）

每筆 violation 帶 `nodes`（最多 20 筆）與 `totalNodes`（實際總數，等同 `affectedCount`）。每個 node：`target`（selector）、`html`（截 200 字）、`summary`（axe `failureSummary` 或自建檢查說明）。自建 CSS 檢查另有 `sheet`、`selector`、`value`、`origin`、`unused`、`zero`。Markdown 範例與 JSON `nodes` 同一份資料來源。

#### `CS2140401C`（字級使用絕對單位）的計數語意

此檢測碼的 `affectedCount` 是**樣式規則數**（不是頁面元素數），故 `unit: "rules"`（其他違規為 `"elements"`）。判定不變，只補資訊：

- 每條規則 node 有 `sheet`（樣式表 URL，去 query）、`origin`（`own`｜`thirdParty`）、`unused`（selector 在目前頁面找不到元素；去除偽元素與偽類後再查，無法判定為 `null`）、`zero: true`（值為 0，如 `0px`，仍列入）。
- 第三方判定：路徑含 `/lib/`、`/vendor/`、`/node_modules/`、`/third-party/`，或與頁面不同網域；常數 `THIRD_PARTY_PATH_SEGMENTS` 在 `scan/official-evaluator.js` 頂部。
- `summary`：`total`、`own`、`thirdParty`、`unused`、`unusedUnknown`、`zero`、`bySheet[]`（`sheet`、`origin`、`count`、`unused`、`examples`）、`ownExamples`（自有規則優先，最多 5 條）。
- `statistics.thirdParty` 是第三方違規規則數的總和，不影響 `total`。
- `nodes` 自有樣式表規則排在前面；報告先列自有範例，再列第三方各樣式表條數與範例。

#### 隱藏元素

ZH-06（表單標籤、按鈕名稱、表格表頭）、ZH-04、ZH-03 只算可見元素：排除 `display:none`、`visibility:hidden`、`hidden` 屬性、`aria-hidden="true"` 祖先與零尺寸元素。sr-only（1px＋裁切）視為可見，仍會報。`type=hidden` 本來就不需標籤。

## 嚴重度定義

| 嚴重度 | 來源 | 處理 |
|---|---|---|
| High | axe impact critical／serious；ZH serious | 必須修復，阻擋簽核 |
| Medium | axe impact moderate；自建檢查多數 | 應盡快修復 |
| Low | axe impact minor；連結、下載格式等 | 排入後續迭代 |
| Pass | 執行且通過的規則 | 只計數於統計 |

## 已知限制

- 跨網域 iframe 與樣式表無法讀取（CORS），樣式類檢查會在備註註明略過數
- 不掃描 PDF 等下載檔內容
- 只掃單一 URL，不爬連結
- 自動檢測不等於合規：E 碼必須人工稽核

## 與 `/a11y` 統一入口的關係

`a11y-website-audit` 已整合至 `/a11y` 統一入口（URL 模式）。互動使用走 `/a11y <URL>`；CI 或腳本整合直接呼叫本 CLI。

| 面向 | `/a11y <URL>` | 直接呼叫 CLI |
| --- | --- | --- |
| 選單引導 | 有（標準 × 等級） | 需手動帶參數 |
| 報告格式 | 決策導向 | Markdown 或 JSON |
| 簽核決策 | 整合至決策流程 | 無 |
| 適用情境 | 一般開發者互動式使用 | CI/CD、腳本整合 |

## 修復對照報告（`a11y-evidence`）

一輪修改完成後產出修改前後對照報告。資料以 `evidence.json`（v1）為唯一來源：`mode`（improvement｜reply）、`project`、`date`、`environments.before|after`、`kpi`、`viewport`、`mask`、`items[]`（`id`、`title`、`note`、`kind` visual｜color｜structure、`fixType`、`checkCode`、`wcag`、`url`、`selector`、`state`、`trigger`、`wait`、`files`、`colors[]`、`structure`、`ax`、`screenshots`、`result`）、`reply[]`（`status`、`circled`、`question`、`answer`、`clientImages[]`、`current[]`）。`capture` 另寫入 `item.crop`（裁切框）與 `current[].screenshot`。

```bash
EV=<DesignVault>/.github/skills/a11y-website-audit/bin/a11y-evidence.js
OUT=<專案>/output/a11y/2026-11-04_Carbon-front

node $EV init    --out $OUT --mode improvement --project Carbon --site 農業淨零資訊網 --scope front --scope-basis "版型 _Layout_forestage"
# 編輯 $OUT/evidence.json 的 items（或 reply）
node $EV capture --manifest $OUT/evidence.json --phase before --base-url https://localhost:44388 --env-label 修改前本機 --commit 1d66da7
# ……修改程式……
node $EV capture --manifest $OUT/evidence.json --phase after  --base-url https://localhost:44388 --env-label 修改後版本 --commit 3eefb4b
node $EV check   --manifest $OUT/evidence.json          # gate：visual 缺修改後截圖 → exit 2
node $EV report  --manifest $OUT/evidence.json --repo <專案> --range 1d66da7..3eefb4b
```

| 子指令 | 說明 |
| --- | --- |
| `init` | 建立 `evidence.json` 與 `screenshots/`；已存在時需 `--force`。`--out` 省略時用 `./output/a11y/{日期}_{專案}-{範圍}`，reply 模式另加 `-reply` |
| `capture` | 依 item 的 `url`＋`selector` 截圖；`colors[]` 讀 computed style 寫入 `before/after`（fg、bg、ratio）與 `large`；`structure` 項目記錄 aria snapshot 第一行到 `ax`。`--only 01,03` 只跑指定 id；reply 的 `current[]` 只在 `--phase after` 截圖 |
| `report` | improvement 產出 `index.html`、`index_A4.html`、`index_完整版.html`（`--variants web,a4,full`）；reply 產出 `index.html`。圖片一律 base64 內嵌。`--repo` 以 `git diff --name-only` 寫回 `kpi.filesChanged`；省略 `--range` 時用 `environments` 兩邊的 commit |
| `check` | visual 缺修改後截圖時把 `result` 設為 `unknown`、列出項目並 exit 2 |

### 截圖條件

- 以 `deviceScaleFactor` 2 擷取（寫入 evidence.json；報告中局部裁切圖以 PNG 實際像素寬顯示（約放大 2 倍仍清晰，超過欄寬時縮到欄寬），整頁圖以「PNG 寬 ÷ 2」的 CSS 寬顯示）；viewport 預設 1280×800（`viewport` 可改）、`reducedMotion`、注入關閉 animation／transition 的 CSS、等 `document.fonts.ready`；`mask`（全域＋item）以灰塊遮蓋。
- 開頁後先等 `load` 與網路閒置（最多 8 秒），再依 `item.wait`（`current[].wait` 同）等待：`selector` 等元素可見、`hidden` 等元素（例如列表的載入遮罩）消失、`ms` 為最後多等的毫秒數（預設 300）。頁面有非同步載入、遮罩或動畫時，請設定 `wait`，否則會截到載入中的畫面。
- 以 selector 所有可見元素的 bbox 聯集＋`padding`（預設 24px）裁切，寫入 `item.crop`。另一階段計算自己的 bbox 與 `item.crop` 取聯集；框擴大時從兩階段的 `*_full.png`（範圍記在 `item.fullRect`）以 Playwright 重新裁切成同一框並印一行資訊，超出整頁圖時裁到邊界。完整版附 `*_full.png`。
- `state` 未填時依準則推定：1.4.3／1.4.6／1.4.11 → `default`；2.4.7／2.4.11／2.4.13 與 `TW-01`／`TW-02` → `focus`（鍵盤 Shift+Tab／Tab 取得 focus-visible，不用 click）；1.4.13 → `hover`；2.5.8 → `target-size`（疊外框與「寬×高」標示，標籤依序放框上／框下並避開彼此）；1.4.10 → `reflow-320`；1.4.12 → `text-spacing`；有 `trigger` → `expanded`（點擊 trigger 後截圖）。
- 檔名 `NN-頁面區塊_修改前.png`（去「・」、空白與檔名非法字元）；reply 目前畫面為 `R{id}-{序}-{標題}_{caption}.png`。

### 判定與報告

- 對比依 WCAG 相對亮度公式，存兩位小數；判定用未進位值（4.495 不算達 4.5）。大字（≥24px 或 ≥18.66px 粗體）與 `nonText: true` 門檻 3，其餘 4.5。實際背景色由元素往上合成到第一個不透明背景，遇 `background-image` 標 `bgUncertain`，報告加註「背景含圖片，需人工確認」。
- 色彩表以「修改前 fg＋bg → 修改後 fg＋bg」合併，`name` 取第一筆；示範文字以 SVG 圖片呈現（保留原色、附替代文字），報告本身才能通過 axe 對比檢查。
- 未提供 `--repo --range` 時 KPI「檔案修改」顯示「未統計」，header 下註明「未提供 git 範圍」。
- visual 缺修改後截圖：報告顯示「無法判定（缺修改後截圖）」，KPI 多一格「項無法判定」，其色彩列不計入「組色彩達 AA」。
- `structure.before/after` 只放行不帶屬性的 `<code></code>`，其他欄位一律 HTML escape；色碼寫入 style 前驗證為 `#RGB`／`#RRGGBB`。
- A4 版固定一個 `.sheet`（210×297mm），以 Chromium 實測，放不下時依序減少畫面對照組數、再減表格列數，並註明「完整內容見網頁版」。無法啟動瀏覽器時最多放 6 組並印警告。
- reply 版型：狀態 tag（「通過」為綠，其他為橘）、reply 行、左客戶圖（`clientImages[].src` 讀本機檔，不存在即報錯）、右目前畫面；支援深色模式。
- 輸出時若專案 `.gitignore` 未忽略 `output/`，只印提醒，不改檔。

### 限制

- 裁切框擴大時需要另一階段的 `*_full.png`；若缺（例如舊版 evidence），印警告並請重跑該階段。
- 只取第一個符合 selector 的元素量色；`opacity`、漸層、圖片背景不納入計算。
- `focus` 需元素可被 Tab 聚焦；`hover`／`expanded` 依賴頁面腳本，動態載入時間過長時請改用 `--only` 個別重跑。
- 需要登入的頁面目前無法擷取。

## 故障排除

- **「無效的 URL」**：URL 必須含 http/https 協定。本機檔案請用簡單 HTTP server 提供。
- **「HTTPS 憑證錯誤」**：目標憑證不受信任（如本機自簽）。信任的開發環境可加 `--ignore-https-errors`。
- **「頁面載入逾時」**：網站載入超過 60 秒；可試 `--skip-images` 或稍後重試。
- **報告出現「無法判定」**：`failedSources` 列出失敗來源（例如 axe 注入失敗），修正後重掃。
- **`Executable doesn't exist`**：執行 `npx playwright install chromium`。

## 相關資源

- [數位發展部 網站無障礙規範](https://accessibility.moda.gov.tw/)
- [WCAG 2.2 Quick Reference](https://www.w3.org/WAI/WCAG22/quickref/)
- [axe-core 規則說明](https://dequeuniversity.com/rules/axe/4.14)
- [NVDA 螢幕閱讀器](https://www.nvaccess.org/)

---

**版本**：3.4.0 | **最後更新**：2026-11-04
