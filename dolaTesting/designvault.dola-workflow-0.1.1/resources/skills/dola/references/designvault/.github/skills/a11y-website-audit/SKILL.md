---
name: a11y-website-audit
description: 網站無障礙快速掃描 Skill。掃描單一 URL，依數位發展部《網站無障礙規範》115.05（WCAG 2.2）自動檢測，輸出台灣檢測碼與 WCAG 準則的 Markdown/JSON 報告。
caller: la-quality
---

# a11y-website-audit — 網站無障礙快速掃描 Skill

一鍵掃描任意 URL，依《網站無障礙規範》115.05 做自動檢測，報告先列台灣檢測碼（C 碼）再列 WCAG 成功準則，並附人工稽核（E 碼）清單。

## 何時用

- 想快速掃描單一網站 URL
- 要做 CI/CD 或腳本整合
- 需要 `/a11y` 之外的直接命令列入口

## 快速判斷

- 基本指令：`node <DesignVault>/.github/skills/a11y-website-audit/bin/a11y-website-audit.js <URL>`
- 標準：`--standard tw|wcag|zh|all`
- 等級：`--level A|AA|AAA`（預設 AA＝A＋AA）
- 格式：`--format markdown|json`
- 可搭配 `--output`、`--checkpoint`、`--skip-images`、`--wait-for-selector`、`--ignore-https-errors`（僅限信任的開發環境）

## 輸入契約

- url: string，required，欲掃描的網站 URL（需含 http/https 協定）
- standard: enum(tw / wcag / zh / all)，optional，預設 tw
  - `tw`：115.05 自動檢測＝axe-core 依等級跑 WCAG 規則並標上 C 碼＋axe 未涵蓋的 C 碼自建檢查＋驗收慣例（ZH）
  - `wcag`：只跑 axe-core WCAG 規則
  - `zh`：只跑驗收慣例（非 115.05 條文）
  - `all`：`tw` 的相容別名
- level: enum(A / AA / AAA)，optional，預設 AA，所有 standard 都生效（決定 axe tag、C 碼與 E 碼範圍）
- format: enum(markdown / json)，optional，預設 markdown
- output/checkpoint/skipImages/waitForSelector: optional，輸出路徑與掃描行為調整參數
- 不支援 `--criteria`（指定單一成功準則）；`--wcag-only` 已過時，等同 `--standard wcag`

## 輸出契約

- 規則來源：`.github/skills/a11y/scan/references/tw-accessibility-115.05.json`（唯一真相）；C 碼 ↔ axe 對應見 `scan/rules/tw-check-code-axe-map.json`
- 每筆違規含 `checkCodes`（可對應時）、`wcag`、`rule`、`severity`（High / Medium / Low）、`affectedCount`、`source`（axe / tw / zh）
- statistics：`total`（不含驗收慣例）、`bySeverity`（High / Medium / Low / Pass）、`bySource`、`rulesRun`、`conventions`
- `manualAudit`：依 `--level` 與偵測到的元件列出需人工稽核的成功準則與 E 碼
- 驗收慣例（ZH）在報告中獨立分區，標示「非 115.05 條文」，不影響合規判定
- 來源失敗：axe 注入失敗或任一檢查出錯時列於 `failedSources`，報告標示「無法判定」，不得看起來像通過
- 降級行為：跨網域 iframe／樣式表無法讀取時於備註標示；PDF 連結不掃描

## 驗收條件

- 0/1：是否依 `--standard` 與 `--level` 決定的規則範圍執行，且所有已啟用來源的結果都進入報告
- 0/1：可對應的違規是否先列台灣檢測碼再列 WCAG 準則
- 0/1：輸出格式是否符合 `--format` 指定
- 0/1：來源失敗或無法掃描的資源是否標示，而非誤判通過

## 修復對照報告

- `bin/a11y-evidence.js init|capture|report|check`：依 `evidence.json` 截修改前後圖、量對比，產出 `index.html`／`index_A4.html`／`index_完整版.html`（reply 模式為提問回覆版）；`check` 在 visual 缺修改後截圖時 exit 2
- 用法、截圖條件、判定規則與限制：`SKILL-DETAIL.md`「修復對照報告」

## 詳細說明

- 完整 CLI 範例、檢查範圍、輸出格式、與 `/a11y` 關係及故障排除：`SKILL-DETAIL.md`
