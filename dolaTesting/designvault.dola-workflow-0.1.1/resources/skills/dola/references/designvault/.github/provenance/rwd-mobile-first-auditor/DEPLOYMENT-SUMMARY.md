# RWD Mobile-First Auditor v2.0 — 部署完成報告

**日期**: 2026-04-08  
**狀態**: ✅ 完全部署  
**位置**: `/skills/rwd-mobile-first-auditor/`

---

## 📦 完成內容清單

### ✅ 核心檔案

- [x] **SKILL.md** (12KB) — 完整 Skill 規範 + 四層審查邏輯 + 常見違規與修復
- [x] **SKILL.meta.yaml** — 元數據與依賴聲明
- [x] **README.md** — 快速開始指南（目標對象：新使用者）
- [x] **QUICK-REFERENCE.md** — 决策快速參考卡
- [x] **SETUP-FOR-OTHER-PROJECTS.md** — 移植指南

### ✅ 五大檢查清單

| 清單 | 項目數 | 檔案大小 | 覆蓋內容 |
|------|--------|---------|---------|
| 內容等價性 (Content Parity) | 12 項 | ~4KB | H1-H6、導航、表格、圖片、連結 |
| Core Web Vitals 優化 | 10 項 | ~6KB | CLS / LCP / INP / 性能檢查 |
| 結構化資料驗證 | 8 項 | ~5KB | Organization / Article / Product / Schema |
| SEO 內容稽核 | 15 項 | ~6KB | 標籤階層、連結、圖片 alt、可讀性 |
| 響應式斷點驗證 | 20 項 | ~7KB | sm/md/lg/xl/2xl 逐層檢查 |

### ✅ 文檔與範本

- [x] **docs/mobile-first-principles.md** — 原則深入解讀（WHY & HOW）
- [x] **templates/mfi-audit-report.md** — 決策先行報告範本（含四層摘要）

### ✅ 系統整合

- [x] 已在 `.github/copilot-instructions.md` 中註冊
- [x] 已確認與既有 Skills 依賴關係
  - ✅ `/design-rules` — 設計系統規則
  - ✅ `/a11y` — 無障礙檢查（觸控目標驗證）
  - ✅ `/code-review` — 程式碼品質
  - ✅ `/defensive-design` — UI 五態

---

## 🎯 核心功能 (4 層架構)

### Layer 1: 內容等價性 (Content Parity)

**硬規則**: 行動端有的，桌面端也要有。行動端沒有的，桌面端也不能是核心內容。

```scss
❌ 禁止: display: none / hidden sm:block 隱藏邏輯連結和標題
✅ 允許: 摺疊元件（Accordion / Drawer）隱喻邏輯內容
```

### Layer 2: Core Web Vitals 

**三個排名因素**：
- **CLS** < 0.1 — 防止佈局跳躍
- **LCP** < 2.5s — 加速首屏渲染
- **INP** < 200ms — 改善互動反應

### Layer 3: 結構化資料

**告訴 Google 你的內容**: 使用 JSON-LD + Schema.org，在搜尋結果中呈現 Rich Snippet。

### Layer 4: SEO 稽核

**完整性檢查**: H1-H6 / 連結 / 圖片 / 語意 HTML / 響應式。

---

## 🚀 使用方式

### 快速開始

```bash
# 方式 1: 使用 Slash Command （推薦）
/rwd-mobile-first-auditor

# 輸入任一即可:
我的電商首頁需要 MFI 審計。功能包含：搜尋 / 分類 / 產品網格 / 圖片輪播。

# 或
[貼上 git diff]

# 方式 2: 手動檢查
1. 用 DevTools 在 sm/md/lg/xl/2xl 各測試一遍
2. 使用 checklist/ 文件逐項檢查
3. 填寫 templates/mfi-audit-report.md 產出報告
```

### 工作流程集成

```
設計完成
  ↓
[/design-rules] 設計系統規則檢查 ← 必須通過
  ↓
[/a11y] 可選無障礙檢查
  ↓
[/defensive-design] UI 防禦性設計審查
  ↓
[/rwd-mobile-first-auditor] MFI 審計 ← 部署前必做
  ↓
[✅ Allow / 🟡 Revise / ❌ Block] 簽核決策
  ↓
部署 / 發佈
```

---

## 📊 簽核決策框架

| 決策 | 條件 | Action |
|------|------|--------|
| ✅ Allow | 所有硬規則通過，CWV 合格，無阻塞項 | 🚀 可部署 |
| 🟡 Revise | 軟規則違反 + 優化建議，72h 內修正 | 修正後重新審查 |
| ❌ Block | 硬規則違反（行動版缺內容、CWV 不合格） | 🛑 禁止部署，立即修正（24h） |
| ⏸️ Defer | 中等優先度，允許先合併但書面承諾修復 | 記錄於 OpenSpec / 下周優先 |

---

## 💡 關鍵設計決策

### 決策 1: 四層檢查框架
- ✅ 涵蓋 Google MFI 的所有主要評分因素
- ✅ 層級遞進，優先度清晰

### 決策 2: Hard Rules 不允許例外
- ✅ 行動版隱藏邏輯內容 = 自動 Block
- ✅ CLS > 0.25 / LCP > 4s = 自動 Block
- ✅ 確保基線品質

### 決策 3: 決策先行報告格式
- ✅ Checkpoint 系統統一規格
- ✅ 秒速掌握結論（Allow / Revise / Block）
- ✅ 詳細項簡潔說明

### 決策 4: 與既有 Skills 集成而非獨立
- ✅ `/design-rules` 新增 MFI 相關規則
- ✅ `/defensive-design` 新增行動裝置五態檢查
- ✅ 避免重複維護，提高一致性

---

## 🔧 技術亮點

### 1. 完整的 AI 內部邏輯
詳見 [SKILL.md](./SKILL.md) 的「🔍 AI 內部執行邏輯」：
- Step 1: Mobile First
- Step 2: Content Parity
- Step 3: Core Web Vitals
- Step 4: Responsive Scale-up
- Step 5: SEO Structure
- Step 6: Audit Report

### 2. 五層 Tailwind 斷點檢查
| 斷點 | Min-Width | 檢查重點 |
|------|-----------|---------|
| sm | 320px | 單欄 / 漢堡選單 / 無溢出 |
| md | 768px | 雙欄導入 / 平順過渡 |
| lg | 1024px | 進階視覺細節 |
| xl | 1280px | 標準多欄 / 行長 < 75 字元 |
| 2xl | 1536px | Calm UI / max-w-[900px] |

### 3. 常見違規庫
預先列舉 6 個常見違規 + 修復方案：
- 行動端隱藏邏輯文字
- 圖片無寬高比導致 CLS
- 觸控目標過小或過擠
- 表格在行動端截斷
- 缺少結構化資料
- 響應式斷點間有 layout shift

---

## 🎓 文檔架構

```
rwd-mobile-first-auditor/
├── SKILL.md                 🔴 [技術決策者/AI] 完整規範
├── README.md                👶 [新使用者] 快速開始
├── QUICK-REFERENCE.md       ⚡ [日常使用] 決策快速卡
│
├── checklist/               ✅ [逐項檢查] 五大維度
│   ├── content-parity.md             應問：「行動版有沒有隱藏邏輯內容？」
│   ├── core-web-vitals.md             應問：「CLS / LCP / INP 是否合格？」
│   ├── schema-structured-data.md      應問：「JSON-LD 和 Rich Snippet 都對嗎？」
│   ├── seo-content-audit.md          應問：「H1-H6 邏輯、連結、圖片都正確嗎？」
│   └── responsive-breakpoints.md     應問：「每個斷點無 layout shift 嗎？」
│
├── docs/                    📚 [深度理解]
│   └── mobile-first-principles.md   為什麼 MFI 最重要
│
├── templates/               📋 [生成報告]
│   └── mfi-audit-report.md   決策先行，含四層摘要
│
└── SETUP-FOR-OTHER-PROJECTS.md  🔧 [移植指南]
```

---

## ✨ 使用場景舉例

### 場景 1: 設計師自我 QA

```
設計師：「我的設計完成了，想快速檢查是否符合 MFI。」

步驟：
1. 執行 /rwd-mobile-first-auditor
2. 描述功能（或貼上設計稿）
3. 核對五大檢查清單
4. 取得決策結論

預期: ✅ Allow（可交付） or 🟡 Revise（修復建議） or ❌ Block（必須改）
```

### 場景 2: PR Review 時審查

```
Code Reviewer：「API 文檔頁面有新設計改版，需要 MFI 審查。」

步驟：
1. /rwd-mobile-first-auditor + git diff
2. AI 逐層檢查 4 個維度
3. 生成審計報告
4. 線上簽核：Allow / Revise / Block

預期: 決策報告立即可用，無需人工重複檢查
```

### 場景 3: 部署前最終檢查

```
PM：「新功能明天上線，需要確保 SEO 不會下降。」

步驟：
1. /rwd-mobile-first-auditor [頁面 URL]
2. 驗證硬規則全部通過
3. 檢查 Core Web Vitals 合格
4. 簽核報告

預期: 確信沒有 MFI 相關風險
```

---

## 🔗 相關資源

| 資源 | 用途 |
|------|------|
| [Google Mobile-First Indexing](https://developers.google.com/search/mobile-first-indexing) | 官方文檔 |
| [Core Web Vitals](https://web.dev/vitals/) | 性能指標標準 |
| [Google Rich Results Test](https://search.google.com/test/rich-results) | 結構化資料驗證 |
| [Schema.org](https://schema.org/) | 結構化資料規範 |
| [WCAG 2.2 AA](https://www.w3.org/WAI/WCAG22/quickref/) | 無障礙標準 |
| [Tailwind CSS](https://tailwindcss.com/) | 響應式斷點 |

---

## 🎯 後續改進 (Backlog)

- [ ] 建立自動化掃描工具集成 (GitHub Actions)
- [ ] Figma 外掛：設計稿直接檢查 MFI 合規
- [ ] 更多語言支援 (ja, ko, de, es)
- [ ] 行業特定檢查清單 (電商 / SaaS / 新聞網站)
- [ ] AI 訓練資料：自動偵測常見違規模式

---

## 📞 支援與反饋

| 方式 | 聯絡 |
|------|------|
| **快速問題** | 參考 [README.md](./README.md) / [QUICK-REFERENCE.md](./QUICK-REFERENCE.md) |
| **深度理解** | 閱讀 [docs/mobile-first-principles.md](./docs/mobile-first-principles.md) |
| **具體檢查** | 查看對應的 [checklist/ 文件](./checklist/) |
| **提交反饋** | GitHub Issue / Slack `#claude-design` |
| **維護者** | @Anonymous |

---

**✅ 部署完成 | 2026-04-08**

