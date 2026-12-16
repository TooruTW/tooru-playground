# 在其他項目中使用 RWD Mobile-First Auditor Skill

本文件說明如何將此 Skill 移植到其他項目（非 DesignVault）。

---

## 快速開始

### 方式 1：複製整個 Skill 資料夾

```bash
# 複製 Skill 到你的專案
cp -r skills/rwd-mobile-first-auditor /your-project/skills/

# 在 Claude Code 或 GitHub Copilot 設定中註冊
# 參考: .vscode/settings.json 或 copilot-instructions.md
```

### 方式 2：參考文檔使用

如果不想複製整個資料夾，只需參考以下核心文檔：

1. [SKILL.md](./SKILL.md) — 完整 Skill 定義
2. [README.md](./README.md) — 快速入門
3. [checklist/](./checklist/) — 五個檢查清單

在你的 AI 指令中引用即可。

---

## 自訂清單項目

### 針對你的專案特性

假設你的項目使用 **Bootstrap** 而非 **Tailwind CSS**：

#### 修改斷點參考

**原始** (Tailwind):
```
sm: 640px / md: 768px / lg: 1024px / xl: 1280px / 2xl: 1536px
```

**Bootstrap 版本**:
```
xs: 0px / sm: 576px / md: 768px / lg: 992px / xl: 1200px / xxl: 1400px
```

修改 [checklist/responsive-breakpoints.md](./checklist/responsive-breakpoints.md) 的表格即可。

### 針對你的業務邏輯

如果你的專案有特殊需求（如電商、SaaS、新聞網站），補充檢查項：

**電商特定檢查**:
- 產品圖片在各斷點是否都清晰可見？
- 價格、庫存狀態在行動版是否突出？
- 購物車在行動版是否易於訪問？

**SaaS 特定檢查**:
- 表單在行動版是否逐行排列（避免 2 欄輸入框）？
- 複雜表格是否改版為卡片？
- API 文檔中的代碼片段是否在行動版可橫向滾動帶出現？

---

## 與既有工具整合

### GitHub Actions CI/CD

若想在每次 PR 時自動執行此 Skill：

```yaml
# .github/workflows/mfi-audit.yml
name: Mobile-First Indexing Audit

on:
  pull_request:
    types: [opened, synchronize]

jobs:
  audit:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Run MFI Audit
        run: |
          # 使用 Lighthouse 自動檢查
          npm install -g lighthouse
          lighthouse ${{ github.event.pull_request.head.sha }} --view
          
          # 生成報告
          # (可選) 上傳至檢查結果
```

### Figma Plugin

如果使用 Figma 作為設計工具，可建立 Plugin 檢查：

```javascript
// Figma Plugin: MFI Auditor

// 檢查設計中是否有 "隱藏於行動版" 的文本框
figma.currentPage.children.forEach(node => {
  if (node.name.includes('hidden-mobile')) {
    console.warn(`❌ 檢測到行動版隱藏元素: ${node.name}`);
  }
});
```

---

## 報告自訂

### 修改報告範本

根據你的組織風格修改 [templates/mfi-audit-report.md](./templates/mfi-audit-report.md)：

**添加團隊資訊**:
```markdown
## 審查團隊

**Reviewer**: [Your Name]
**Team**: [Your Team Name]
**Project**: [Your Project Name]
**Sprint**: [Sprint Number]
```

**添加 SLA 承諾**:
```markdown
## SLA 承諾

- 🔴 High Priority: 24h 內修復
- 🟡 Medium Priority: 72h 內修復  
- 🟢 Low Priority: 下一個 Sprint 修復
```

---

## 多語言支援

此 Skill 目前支援 **繁體中文 (zh-TW)** 和 **英文 (en)**。

### 翻譯為其他語言

1. 複製所有 `.md` 文件
2. 翻譯為目標語言
3. 依照 `LANGUAGE_CODE` 命名：
   ```
   SKILL.zh-TW.md
   SKILL.en.md
   SKILL.ja.md  ← 日文
   SKILL.ko.md  ← 韓文
   ```

---

## 常見問題

**Q: 我的專案不用 Tailwind，能用此 Skill 嗎？**

A: 能。所有檢查都是通用的，只需在 [checklist/responsive-breakpoints.md](./checklist/responsive-breakpoints.md) 將 Tailwind 斷點換成你的 CSS 框架斷點即可。

---

**Q: 能否自訂簽核決策框架？**

A: 能。修改 [SKILL.md](./SKILL.md) 中的「簽核決策框架」表格，根據你的 SLA 調整 High/Medium/Low 的定義。

---

**Q: 此 Skill 有遞迴依賴嗎？**

A: 是的，建議同時使用：
- `design-rules` — 設計系統規則
- `a11y` — 無障礙檢查（含觸控目標驗證）
- `code-review` — 程式碼品質（含響應式程式碼檢查）

確保在你的工具中也註冊這些 Skill。

---

## 貢獻與回饋

若你在使用本 Skill 時發現改進機會，歡迎提交 Pull Request 或 Issue：

1. Fork DesignVault repo
2. 建立 feature branch: `git checkout -b feature/mfi-improvement`
3. 提交 PR 並說明改進內容

---

## 聯絡

- **Maintainer**: @Anonymous
- **Issue Tracker**: [GitHub Issues](https://github.com/designvault/issues)
- **Slack**: `#claude-design` (DesignVault 團隊)

