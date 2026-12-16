# RWD Mobile-First Auditor v2.0 — 使用快速參考卡

**觸發命令**:
```
/rwd-mobile-first-auditor
```

---

## 📋 完整 Skill 結構

```
skills/rwd-mobile-first-auditor/
├── SKILL.md                          🔴 主文檔 (完整規範、四層審查)
├── SKILL.meta.yaml                   元數據與依賴
├── README.md                         👶 快速開始指南
├── SETUP-FOR-OTHER-PROJECTS.md       🔧 移植到其他項目
│
├── checklist/                        ✅ 五大檢查維度
│   ├── content-parity.md             核心課題：行動≠隐藏
│   ├── core-web-vitals.md            CLS / LCP / INP 優化
│   ├── schema-structured-data.md     JSON-LD 與 Rich Snippet
│   ├── seo-content-audit.md          H1-H6 / 連結 / 圖片 Alt
│   └── responsive-breakpoints.md     sm/md/lg/xl/2xl 分層驗證
│
├── docs/                             📚 深度知識
│   └── mobile-first-principles.md    為什麼 MFI 重要
│
└── templates/                        📋 報告與計畫
    └── mfi-audit-report.md           決策先行報告範本
```

---

## 🎯 核心檢查邏輯 (AI 內部運作)

```
[Input] ─→ [Step 1: Mobile First]
             ↓
         [Step 2: Content Parity]
             ↓
         [Step 3: Core Web Vitals]
             ↓
         [Step 4: Responsive Scale-up]
             ↓
         [Step 5: SEO Structure]
             ↓
         [Step 6: Audit Report] ─→ [Output]
```

---

## 🔴 硬規則 (違反 = Block)

| 違反項 | 優先度 | 修復時間 | 理由 |
|------|--------|--------|------|
| 行動端隱藏 H1 / 導航連結 / 重要 CTA | 🔴 High | 24h | Google Crawler 無法索引 |
| CLS > 0.25 / LCP > 4s | 🔴 High | 24h | 排名因素，直接降低分數 |
| 觸控目標 < 44x44px | 🔴 High | 24h | WCAG 2.2 AA 無障礙要求 |
| H1-H6 標籤階層亂序 | 🔴 High | 24h | SEO 信號混亂 |

---

## 🟡 軟規則 (優化建議，允許例外)

| 優化項 | 優先度 | 修復時間 | 好處 |
|------|--------|--------|------|
| 添加 dateModified 至 Schema | 🟡 Medium | 72h | Rich Snippet 顯示更新時間 |
| 圖片使用 fetchpriority="high" | 🟡 Medium | 72h | LCP 可快 0.5-0.8s |
| 設定 srcset 實現響應式圖片 | 🟡 Medium | 4h | 減少行動版下載體積 |
| 頁面最大寬度限制 < 1200px | 🟡 Medium | 無限 | Calm UI 改善閱讀體驗 |

---

## 🟢 最佳實踐 (自由空間)

- ✅ 圖片懶載入 (loading="lazy")
- ✅ 字型優化 (font-display: swap)
- ✅ 次要資源延遲載入
- ✅ CSS-in-JS vs  CSS Module （框架選擇）

---

## 📊 簽核決策框架

```
決策結論 (必選一):

✅ Allow
  ├─ 所有硬規則通過
  ├─ 軟規則 80% 以上符合
  └─ 無阻塞性問題

🟡 Revise
  ├─ 軟規則違反 (可申請例外)
  ├─ 優化建議 72h 內完成
  └─ 先改後發布

❌ Block
  ├─ 硬規則違反 (不允許例外)
  ├─ 行動版內容缺失
  ├─ CWV 不合格 (CLS > 0.25)
  └─ 必須立即修正

⏸️ Defer (允許先合併，下周修復)
  ├─ 中等優先度項目
  ├─ 需書面承諾修復時間
  └─ 記錄於 OpenSpec Checkpoint
```

---

## 🧪 驗收清單 (簽核前)

使用此清單確保簽核有效：

- [ ] 在 `sm (320px)` 測試無內容遺漏
- [ ] 在 Chrome DevTools "Slow 4G" 測試 LCP < 2.5s
- [ ] 使用 Google PageSpeed Insights 檢查 CWV
- [ ] 使用 Google Rich Results Test 驗證 Schema
- [ ] Lighthouse SEO Score ≥ 90/100
- [ ] 所有按鈕 ≥ 44x44px（DevTools 測量）
- [ ] 文字對比度 ≥ 4.5:1（WebAIM 檢查工具）

---

## 🔗 相關 Skills

| Skill | 用途 | 觸發時機 |
|------|------|--------|
| [`/design-rules`](../design-rules/) | 設計系統規則 | 設計完成後 |
| [`/a11y`](../a11y/) | WCAG 2.2 AA 無障礙 | 設計完成後（可選） |
| [`/defensive-design`](../defensive-design/) | UI 五態韌性 | PR Review 前 |
| [`/code-review`](../code-review/) | 程式碼品質 | PR Review 時 |
| [`/rwd-mobile-first-auditor`](../) | **MFI 審計** ← 你在這裡 | 部署前 SEO 審查 |

---

## 💡 快速診斷

**快速問卷** — 回答以判斷是否需要 MFI 審計：

```
Q1: 是否有行動版設計？
  ❌ 否 → 先完成行動版設計
  ✅ 是 → 續行

Q2: 行動版是否隱藏了邏輯連結或標題？
  ✅ 是 → 🔴 Block! 必須審計
  ❌ 否 → 續行

Q3: Google Search Console 是否報告「Mobile Usability Issues」？
  ✅ 是 → 🟡 建議審計
  ❌ 否 → 續行

Q4: 你查過 Core Web Vitals 嗎？
  ❌ 否 → 🟡 建議先查 PageSpeed Insights
  ✅ 查過且合格 → ✅ Allow（快速通過）
```

---

## 📞 需要幫助？

1. **快速問題** → 參考 [README.md](./README.md)
2. **深度理解** → 閱讀 [docs/mobile-first-principles.md](./docs/mobile-first-principles.md)
3. **具體檢查** → 查看對應 [checklist/ 文件](./checklist/)
4. **提交反饋** → GitHub Issue 或 Slack `#claude-design`

---

**Last Updated**: 2026-06-23  
**Version**: 2.0  
**Maintained by**: @Anonymous

