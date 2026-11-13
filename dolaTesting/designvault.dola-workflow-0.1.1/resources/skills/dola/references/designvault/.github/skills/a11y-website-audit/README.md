# a11y-website-audit — 網站無障礙掃描

網站已上線？貼網址進來，依數位發展部《網站無障礙規範》115.05（WCAG 2.2）自動檢測，拿到標好台灣檢測碼與 WCAG 準則的違規清單，以及待人工稽核的評量碼清單。

## 什麼時候用

網站上線後，或定期稽核時。跟 `a11y` 的差別：這個給 URL，那個給程式碼。

## 給什麼材料

- 可訪問的網站 URL（含 http/https）

## 在 Copilot 裡說什麼

```
請掃描 https://your-site.com 的無障礙問題
```

或直接用 CLI（從 DesignVault 執行，不複製到其他專案）：

```bash
node <DesignVault>/.github/skills/a11y-website-audit/bin/a11y-website-audit.js https://your-site.com --level AA
```

## 會拿到什麼

- 自動檢測違規：先列台灣檢測碼（如 `HM1110100C`），再列 WCAG 準則（如 1.1.1），嚴重度 High / Medium / Low
- 驗收慣例（ZH，非 115.05 條文）獨立分區
- 人工稽核項目：依等級列出成功準則與稽核評量碼（E 碼）

規則唯一真相：`.github/skills/a11y/scan/references/tw-accessibility-115.05.json`。

## 修改完成後：修復對照報告

```bash
EV=<DesignVault>/.github/skills/a11y-website-audit/bin/a11y-evidence.js
node $EV init    --out <專案>/output/a11y/<日期>_<專案>-front --mode improvement --project <名> --site <網站名> --scope front
node $EV capture --manifest <dir>/evidence.json --phase before --base-url <修改前網址>
node $EV capture --manifest <dir>/evidence.json --phase after  --base-url <修改後網址>
node $EV check   --manifest <dir>/evidence.json
node $EV report  --manifest <dir>/evidence.json
```

產出 `index.html`（網頁版）、`index_A4.html`（A4 單頁）、`index_完整版.html`，圖片內嵌、單檔可轉寄；`--mode reply` 產出「左客戶截圖、右目前畫面」的提問回覆版。細節見 `SKILL-DETAIL.md`。

## 技術棧

- **Playwright** — 無頭瀏覽器
- **axe-core 4.14** — WCAG 規則引擎（本機套件注入）
- **Node.js 20+**

## 開發

```bash
npm install
npx playwright install chromium   # 首次使用
node bin/a11y-website-audit.js https://example.com
npm test        # 無瀏覽器時，真實瀏覽器測試會自動跳過
npm run lint
```

## 已知限制

- 跨網域 iframe 與樣式表無法完整掃描（CORS）
- 不掃描 PDF 等下載檔內容
- 僅掃描單一 URL
- 自動檢測不等於合規，E 碼需人工稽核

## License

MIT

---

**更新日期**：2026-11-04  
**版本**：3.4.0  
**維護者**：DesignVault Team
