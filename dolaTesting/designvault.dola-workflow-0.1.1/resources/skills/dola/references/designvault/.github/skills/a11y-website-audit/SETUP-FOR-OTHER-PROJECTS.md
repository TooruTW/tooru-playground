# `/a11y-website-audit` Skill 整合指南

> 📖 **通用安裝步驟**：先閱讀 [Skills 通用整合指南](../_core/COMMON-SETUP-GUIDE.md)
> 本文檔僅包含 `a11y-website-audit` **特定配置**

**適用於**：任何需要掃描網站無障礙的專案
**最後更新**：2026-11-04

---

## 原則：從 DesignVault 引用，不複製

本 skill 只在 DesignVault 保留一份，規則檔 `.github/skills/a11y/scan/references/tw-accessibility-115.05.json` 也以相對路徑讀取。**不要把 skill 複製到其他專案**，也沒有發佈到 npm；其他專案一律直接呼叫 DesignVault 裡的 CLI。

```bash
# 一次性準備（在 DesignVault 的 skill 資料夾）
cd <DesignVault>/.github/skills/a11y-website-audit
npm install
npx playwright install chromium
```

---

## 命令列參數

```
node <DesignVault>/.github/skills/a11y-website-audit/bin/a11y-website-audit.js <URL> [OPTIONS]
```

| 參數 | 類型 | 說明 |
|------|------|------|
| `--standard` | tw\|wcag\|zh\|all | 規則來源（預設 tw；all 為 tw 別名） |
| `--level` | A\|AA\|AAA | 檢測等級（預設 AA＝A＋AA） |
| `--format` | markdown\|json | 輸出格式（預設 markdown） |
| `--output` | string | 輸出檔案路徑 |
| `--checkpoint` | boolean | 另存至執行目錄下的 `openspec/checkpoints/` |
| `--operator` | string | checkpoint 檔名中的執行者 |
| `--wait-for-selector` | string | 等待特定選擇器後再掃描 |
| `--skip-images` | boolean | 攔截圖片請求以加速掃描 |
| `--wcag-only` | boolean | 已過時，等同 `--standard wcag` |

不支援 `--criteria`、`--timeout`、設定檔與環境變數；未知旗標會直接報錯。

### 使用範例

```bash
AUDIT=<DesignVault>/.github/skills/a11y-website-audit/bin/a11y-website-audit.js

# 在目標專案根目錄執行，報告存到該專案的 openspec/checkpoints/
node $AUDIT https://example.gov.tw --level AA --checkpoint --operator "王小明"

# 等待動態內容後再掃
node $AUDIT https://example.com --skip-images --wait-for-selector ".data-table"

# 給自動化流程的 JSON
node $AUDIT https://example.com --format json --output audit-result.json
```

---

## 整合到 CI/CD

CI 需要同時取得 DesignVault 與目標專案，再呼叫 DesignVault 裡的 CLI：

```yaml
steps:
  - checkout: self
  - checkout: DesignVault          # 依 CI 平台設定多 repo checkout
  - script: |
      cd $(Build.SourcesDirectory)/DesignVault/.github/skills/a11y-website-audit
      npm install
      npx playwright install --with-deps chromium
      node bin/a11y-website-audit.js https://staging.example.gov.tw \
        --format json --output $(Build.ArtifactStagingDirectory)/a11y.json
```

CLI 在掃描失敗（URL 無效、載入逾時）時以非零結束；違規本身不會讓 CLI 失敗，需要擋版時請讀 JSON 的 `compliant` 或 `statistics.bySeverity.High` 自行判斷。

---

## 報告格式

### Markdown

- **合規狀態**：未發現違規／不符合／無法判定（有來源失敗）
- **檢查統計**：執行規則數、High / Medium / Low / Pass、各來源違規數
- **自動檢測發現**：依嚴重度分組，每筆先列台灣檢測碼再列 WCAG 準則
- **驗收慣例（非 115.05 條文）**：ZH 檢查結果，不影響合規判定
- **人工稽核項目**：依等級列出成功準則與稽核評量碼
- **簽核區**

### JSON

主要欄位：`wcagLevel`、`standard`、`axeVersion`、`compliant`、`violations[]`（`checkCodes`、`wcag`、`rule`、`severity`、`source`、`affectedCount`）、`conventionChecks[]`、`manualAudit`、`failedSources[]`、`statistics`。

範例見 [examples/sample-audit.md](./examples/sample-audit.md)。

---

## 開發與貢獻（在 DesignVault 內）

- **規則資料**：不要手改 `tw-accessibility-115.05.json`；規範改版時用 `../a11y/scan/references/tools/parse_tw_spec.py` 重新產生。
- **C 碼對應**：`scan/rules/tw-check-code-axe-map.json`，每個 C 碼歸入 `axe`、`custom` 或 `unmapped`；測試會驗證碼存在於規則檔、axe 規則 id 存在於 axe-core。
- **自建檢查**：`scan/official-evaluator.js` 的 `CHECK_META` 與頁面內 `CHECKS`。
- **驗收慣例**：`scan/rules/zh-rules-checker.js`。
- **測試**：`npm test`（含真實 Chromium 測試，無瀏覽器時自動跳過）、`npm run lint`。

---

## 相關資源

- 🇹🇼 [數位發展部 網站無障礙規範](https://accessibility.moda.gov.tw/)
- 📖 [WCAG 2.2 Quick Reference](https://www.w3.org/WAI/WCAG22/quickref/)
- 🎯 [axe-core API](https://github.com/dequelabs/axe-core/blob/develop/doc/API.md)
- 🎭 [Playwright](https://playwright.dev/)

---

**版本**：3.0.0
**最後更新**：2026-11-04
