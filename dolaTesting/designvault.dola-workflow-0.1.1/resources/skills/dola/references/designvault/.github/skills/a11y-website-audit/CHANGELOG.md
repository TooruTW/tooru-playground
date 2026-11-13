# CHANGELOG — `/a11y-website-audit` Skill

所有項目的重大更改均在本文件中記錄。

本項目遵循 [語義化版本](https://semver.org/lang/zh-CN/)。

---

## [3.4.0] - 2026-11-04

### ✨ Added

- JSON 輸出每筆 violation 新增 `nodes`（最多 20 筆：`target`、`html`、`summary`，自建 CSS 檢查另有 `sheet`、`selector`、`value`、`origin`、`unused`、`zero`）與 `totalNodes`；`unit`（`elements`｜`rules`）。Markdown 範例與 JSON 同一份資料。
- `--ignore-https-errors`（預設關，僅限信任的開發環境）；憑證錯誤時錯誤訊息提示此旗標。
- `CS2140401C` 來源標示：每條規則記錄 `sheet`、`origin`（`own`｜`thirdParty`）、`unused`、`zero`；JSON／報告補 `summary`（依樣式表分組、自有／第三方／未使用條數）；`statistics.thirdParty`。

### 🔧 Changed

- `CS2140401C` 的數量改稱「N 條規則」（原「影響元素」其實是樣式規則數）；`affectedCount` 保留。通過／不通過判定不變。
- ZH-06（表單標籤、按鈕名稱、表格表頭）、ZH-04、ZH-03 只算可見元素，排除 `display:none`、`visibility:hidden`、`hidden`、`aria-hidden` 祖先與零尺寸元素；sr-only 仍會報。

---

## [3.3.0] - 2026-11-04

### ✨ Added

- a11y-evidence 的 capture 開頁後預設多等網路閒置，並支援每個項目（含回覆的 current）的 `wait`：`selector` 等元素可見、`hidden` 等載入遮罩消失、`ms` 最後多等毫秒數。避免截到列表載入中或動畫進行中的畫面。

---

## [3.2.0] - 2026-11-04

### ✨ Added

- **修復對照報告 `bin/a11y-evidence.js`**（`init`／`capture`／`report`／`check`）：以 `evidence.json` v1 驅動，Playwright 截修改前後圖（固定 viewport、關動畫、等字型、mask、依 bbox 聯集＋padding 裁切且前後同框）、依準則觸發 focus／hover／target-size／reflow-320／text-spacing／expanded 狀態、讀實際前景與背景色算對比、記錄 aria snapshot。
- 報告版型：改善對照的網頁版、A4 單頁版（實測不溢出）、完整版（整頁 viewport 圖、檢測碼／WCAG、檔案、無障礙樹前後），以及提問回覆版（支援深色模式）。圖片 base64 內嵌，報告本身通過 axe WCAG A／AA。
- `check` gate：visual 缺修改後截圖時標為 `unknown` 並 exit 2，報告顯示「無法判定」且不計入通過。
- 截圖以 deviceScaleFactor 2 擷取，局部裁切圖以 PNG 實際像素寬顯示（不超過擷取解析度），整頁圖以 CSS 寬顯示；修改後元素變大時與修改前裁切框取聯集，從整頁圖重新裁切兩張；target-size 標籤避開彼此；未提供 git 範圍時 KPI 顯示「未統計」。
- `npm run lint` 範圍加入 `bin/`。

---

## [3.1.0] - 2026-11-04

### ✨ Added

- 驗收慣例 **ZH-11 互動元件語意與 CSP 相容**：偵測 `javascript:` 網址、`onclick` 等行內事件屬性、`<a href>` 加 `role="button"`、`href="#"` 充當按鈕。這些寫法在 CSP 只允許 nonce 時會被瀏覽器擋下，並使中鍵與 Ctrl＋點擊無法另開分頁。人工驗收清單見 `a11y/review/checklist/interaction-csp.md`。

---

## [3.0.0] - 2026-11-04

### 💥 Breaking Changes

- **規則來源改為《網站無障礙規範》115.05**：唯一真相為 `.github/skills/a11y/scan/references/tw-accessibility-115.05.json`（數位發展部 115 年 5 月版，依 WCAG 2.2）。刪除來源不明、只有 6 條且使用舊 E 碼的 `scan/rules/taiwan-official-wcag-a.json`，以及未被載入且內容有誤的 `scan/rules/wcag-rules.json`。
- **輸出代碼改變**：違規先列 115.05 軟體檢測碼（C 碼，如 `HM1110100C`），再列 WCAG 成功準則；舊版自建檢查的 `HM1110100E`、`HM1110103E`、`HM1130107E`、`HM1240404E`、`GN1330201E`、`GN1410200E` 不再產出。
- **`--standard tw` 範圍改變**：由「只跑 6 條官方規則」改為 axe WCAG 規則＋axe 未涵蓋的 C 碼自建檢查＋驗收慣例；`all` 成為 `tw` 的別名。
- **嚴重度統一為 High / Medium / Low / Pass**，取代 CRITICAL / HIGH / MEDIUM；statistics 改為 `total`、`conventions`、`rulesRun`、`bySeverity`、`bySource`（`axe`/`tw`/`zh`）。
- JSON 輸出新增 `checkCodes`、`rule`、`severity`、`axeVersion`、`spec`、`conventionChecks`、`manualAudit`，移除 `priority`、`manualCheckItems`。

### 🐛 Fixed

- `--level` 無作用：axe 改以 `runOnly` 依等級篩 WCAG tag，best-practice 不再算違規；報告標示實際等級。
- axe 從 CDN 載 4.7.0、失敗時回傳空結果：改注入本機 `axe-core` 4.14，失敗列入 `failedSources`，報告標示「無法判定」。
- WCAG 準則解析錯誤（`wcag1412` 被解成 `1.4.1.2`）。
- `--skip-images` 無效：圖片攔截改在載入頁面前設定。
- 自建檢查誤報：合法裝飾圖 `alt=""`、`aria-hidden` 的 svg、`<label for>`、`type=hidden`、有文字的按鈕、連結沒 title（非 A/AA 要求）不再被報；巢狀表格選擇器、不存在的「1.1.3」準則移除。與 axe 重疊者交給 axe。
- ZH-02 不再因網址、數字、英文句子而報；ZH-03 修正無效的 `:has-text` 選擇器；ZH-04 不再把一般數字欄位與原生日期欄位當成缺格式提示。

### ✨ Added

- `scan/rules/tw-check-code-axe-map.json`：28 個 C 碼對應 axe 規則、自建檢查或人工稽核。
- 自建檢查：HM1110106C、HM1130103C、HM1130104C（補 placeholder）、HM1130105C、HM1240400C、ME1320200C、CS2140401C、CS3140802C、HM3240900C、HM3241000C。
- 報告「人工稽核項目」：依等級與偵測到的元件列出成功準則與 E 碼。
- 真實瀏覽器測試 `tests/browser.integration.test.js`（無 Chromium 時自動跳過）。

### 🔧 For Maintainers

- 刪除 `scan/evaluator.js`、`scan/rules/rule-mapper.js` 與其測試（只為 `wcag-rules.json` 存在）；刪除以假 page 物件驗證選擇器的 `official-evaluator`、`zh-rules-checker` 單元測試。
- 新增 `scan/tw-spec.js` 載入規則檔與對應表。
- `examples/agrinetzero-audit.json` 為 1.x 格式的歷史紀錄，不追改；`examples/sample-audit.md` 改為 3.0.0 格式範例。

---

## [2.0.0] - 2026-07-31

### 💥 Breaking Changes

- **規則代號由 `TW-` 改為 `ZH-`**：本 skill 的 10 條自建檢查改用 `ZH-01` ~ `ZH-10`。

  原因：`TW-01` ~ `TW-06` 在 `a11y/scan`（本機路徑引擎）中已對應數位發展部無障礙規範 110.07 的既有項目（定位點、Access Key、網站導覽、Landmark Roles、Freego 相容性、無障礙說明頁），該編號在無障礙標章申請脈絡下有外部意義。本 skill 的檢查是自建的繁體中文在地化品質檢查，與法規編號無對應關係，卻佔用了同一組代號——同一句「跑 TW-03」會依走到哪個引擎得到完全不同的結果。

  詳見 OpenSpec change `fix-p0-rule-conflicts`。

  | 舊代號 | 新代號 | 檢查項目 |
  |---|---|---|
  | TW-01 | `ZH-01` | 繁體中文排版 - 行長與行高 |
  | TW-02 | `ZH-02` | 繁體中文排版 - 標點符號一致性 |
  | TW-03 | `ZH-03` | 身分驗證無障礙 - 驗證碼替代方案 |
  | TW-04 | `ZH-04` | 政府/金融表單 - 日期與金額格式 |
  | TW-05 | `ZH-05` | 長者與慢性病患者文字放大選項 |
  | TW-06 | `ZH-06` | 螢幕閱讀器測試 - 繁體中文相容性 |
  | TW-07 | `ZH-07` | 簡化語言要求 - 避免複雜文案 |
  | TW-08 | `ZH-08` | PDF 無障礙標準 - PDF/UA 合規 |
  | TW-09 | `ZH-09` | 多種下載格式支援 |
  | TW-10 | `ZH-10` | 繁體中文朗讀支援 |

### 🔧 For Maintainers（維護者視角）

- 檔案更名：`scan/rules/tw-rules-checker.js` → `zh-rules-checker.js`、`scan/rules/tw-rules.json` → `zh-rules.json`、`tests/tw-rules-checker.unit.test.js` → `zh-rules-checker.unit.test.js`
- 函式更名：`checkTW01…` ~ `checkTW06…` → `checkZH01…` ~ `checkZH06…`、`runAllTWChecks` → `runAllZHChecks`
- `examples/agrinetzero-audit.json` 為 2026-04-08 的真實掃描紀錄，保留原始 `TW-` 代號不追改，僅加註對照說明
- 本文件 1.0.0 以下的歷史條目保留原始 `TW-` 字樣，不回溯改寫

---

## [1.0.0] - 2026-04-09

### 🎯 For Users（使用者視角）

#### 核心功能
- ✨ **網站無障礙自動掃描**：WCAG 2.2 A/AA 級（40 項自動檢查）
- ✨ **台灣在地規範檢查**：TW-01 ~ TW-06（6 項自訂檢查）
- ✨ **雙格式報告**：Markdown（人類可讀）與 JSON（機器可讀）
- ✨ **OpenSpec Checkpoint 整合**：自動存檔至 `openspec/checkpoints/`
- ✨ **CLI 工具**：`a11y-website-audit` 命令，支援多種參數
- ✨ **完整文檔**：SKILL.md、SETUP-FOR-OTHER-PROJECTS.md、範例報告

#### 何時使用
✅ 新網站上線前的合規檢查  
✅ 定期無障礙稽核（每月/每季度）  
✅ 設計變更後驗證無障礙影響  
✅ 政府/企業客戶的審核要求  
✅ CI/CD 流程中的自動化檢查

❌ 不用於設計階段的品味評估（用 `/defensive-design`）  
❌ 不用於程式碼品質審查（用 `/code-review`）

---

### 🔧 For Developers（開發者視角）

#### 技術實現
- **掃描引擎**：Playwright + axe-core 4.x
- **台灣規範評估器**：`scan/official-evaluator.js`（自動+人工混合檢測）
- **報告生成器**：`scan/formatter.js`（雙格式輸出）
- **CLI 入口**：`bin/a11y-website-audit.js`

#### 依賴項
```json
{
  "playwright": "^1.41.0",
  "axe-core": "^4.8.0"
}
```

#### 測試覆蓋
- **TW 規則單元測試**：6 個測試用例，全部通過
- **測試檔案**：`tests/tw-rules.test.js`
- 使用 Mock Page 對象進行隔離測試

#### DesignVault 生態整合
- **CLAUDE.md**：新增 § 11（網站無障礙審計員）
- **copilot-instructions.md**：新增 Skill 說明與協作地圖
- **Skills 協作地圖**：4 個 → 5 個 Skills

---

### 📋 台灣在地規範（TW-01 ~ TW-06）

| 代碼  | 檢查項                          | 類型         | 優先度   |
| ----- | ------------------------------- | ------------ | -------- |
| TW-01 | 繁體中文排版（行長、行高）      | 🔶 人工      | High     |
| TW-02 | 全形標點符號一致性              | ✅ 自動+人工 | Medium   |
| TW-03 | 驗證碼無障礙替代                | ✅ 自動      | Critical |
| TW-04 | 日期/金額格式標示               | ✅ 自動+人工 | Medium   |
| TW-05 | 文字放大選項                    | ✅ 自動      | Medium   |
| TW-06 | 螢幕閱讀器相容性（NVDA）        | 🔶 人工      | High     |

---

### 📚 文檔結構

```
skills/a11y-website-audit/
├── SKILL.md                          # 功能詳解
├── README.md                         # 快速開始
├── SETUP-FOR-OTHER-PROJECTS.md      # 整合指南
├── CHANGELOG.md                      # 本檔案
├── bin/a11y-website-audit.js         # CLI 入口
├── scan/                             # 掃描引擎
│   ├── index.js                      # 主流程
│   ├── evaluator.js                  # WCAG 評估
│   ├── official-evaluator.js         # TW 規範評估
│   └── formatter.js                  # 報告生成
├── examples/                         # 範例報告
│   ├── sample-audit.md
│   └── agrinetzero-audit.json
└── tests/                            # 測試
    └── tw-rules.test.js
```

---

### ⚠️ 已知限制

- **單一 URL**：目前僅支援單個網站掃描
- **動態內容**：對高度依賴 JavaScript 的內容支援有限（可用 `--wait-for-selector` 改善）
- **認證頁面**：暫不支援需要登入的頁面掃描
- **手動檢查**：TW 規範多數需人工確認（如中文排版）

---

### 🚀 未來計畫

- [ ] 批量 URL 掃描支援
- [ ] 認證頁面支援（cookie/session 注入）
- [ ] 更多台灣規範檢查項（金融、政府特定需求）
- [ ] 與 Lighthouse CI 整合
- [ ] GitHub Actions 預構建 workflow

---

## 版本號規則

- **MAJOR.MINOR.PATCH**
  - **MAJOR**：不相容的 API 變更
  - **MINOR**：向後相容的新功能
  - **PATCH**：向後相容的錯誤修復

---

**完整文檔**：[SKILL.md](./SKILL.md)  
**整合指南**：[SETUP-FOR-OTHER-PROJECTS.md](./SETUP-FOR-OTHER-PROJECTS.md)
- **国际化** — 目前仅支持繁体中文（台湾）规范，对其他语言的支持有限

---

## 未来计划

### v1.1（计划中）
- [ ] 支持多 URL / 网站地图批量扫描
- [ ] 批量报告聚合与趋势分析
- [ ] Slack / Teams 集成，自动发送审查报告通知
- [ ] 网站爬虫支持，自动发现所有可达页面
- [ ] 性能审计整合（Core Web Vitals）

### v1.2（探索中）
- [ ] 国际语言支持（简体中文、日文、韩文等）
- [ ] 自定义规则编写 API
- [ ] 规则库版本管理与更新机制
- [ ] 详细的修复成本估算（工时 / 复杂度）

### v2.0（前景愿景）
- [ ] 设计系统集成（Figma → token → WCAG 检查）
- [ ] A/B 测试框架（对比修复前后的合规改善）
- [ ] 无障碍培训模块（自动生成学习路径）

---

## 依赖变更

| 包名 | 版本 | 用途 |
|-----|------|------|
| axe-core | ^4.7.0 | WCAG 自动检查引擎 |
| playwright | ^1.40.0 | 无头浏览器自动化 |

> commander（^11.0.0，命令列参数解析）已於 2026-09-04 移除，改用 Node 內建
> `node:util.parseArgs`，避免乾淨環境（無 `npm install`）下 `test:a11y` 缺依賴失敗。

---

## 贡献者

- @Anonymous — 核心实现
- DesignVault 团队 — 需求与测试

---

## 许可证

MIT License — 详见 [LICENSE](../../../LICENSE)

---

**下一个版本**：v1.1（计划与用户反馈后发布）
