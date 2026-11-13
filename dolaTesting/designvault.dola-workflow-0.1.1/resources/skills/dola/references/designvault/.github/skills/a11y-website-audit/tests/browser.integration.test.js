/* 以真實 Chromium 與 HTML 驗證規則（無瀏覽器時跳過） */

import { describe, test, before, after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import https from "node:https";
import { readFileSync } from "node:fs";
import { chromium } from "playwright";
import { AccessibilityScanner } from "../scan/scanner.js";
import { OfficialAccessibilityEvaluator } from "../scan/official-evaluator.js";
import {
  checkZH02Punctuation,
  checkZH03CaptchaAccessibility,
  checkZH04FormatStandards,
  checkZH06ScreenReaderCompatibility,
  checkZH11InteractionCsp,
} from "../scan/rules/zh-rules-checker.js";
import { normalizeAxeViolation } from "../scan/normalize.js";
import { axeRulesForLevel } from "../scan/tw-spec.js";
import runScan from "../scan/index.js";

const fixture = (name) => readFileSync(new URL(`./fixtures/${name}`, import.meta.url));

const PIXEL =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";

/* 合法寫法，AA 只應出現一個低對比違規 */
const GOOD_HTML = `<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><title>合法頁</title>
<style>body{font-size:1rem;line-height:1.6}</style></head><body><main>
<h1>標題</h1>
<img src="${PIXEL}" alt="">
<svg aria-hidden="true" width="8" height="8"><circle cx="4" cy="4" r="4"/></svg>
<label for="name">姓名</label><input id="name" type="text">
<label>電子郵件<input type="email"></label>
<input type="hidden" name="token" value="x">
<button>送出</button>
<button aria-label="關閉"><svg aria-hidden="true" width="8" height="8"></svg></button>
<p>網址 https://example.com/a,b.html 金額 1,234.56 元，日期 2026-11-04，版本 v1.2.3。</p>
<p>English sentence, with commas. And periods.</p>
<p style="color:#777;background:#fff">低對比文字</p>
</main></body></html>`;

/* 已知違規 */
const BAD_HTML = `<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><title>違規頁</title>
<style>.small{font-size:12px}</style></head><body><main>
<h1>標題</h1>
<img src="${PIXEL}" alt="" title="裝飾">
<img src="${PIXEL}">
<label for="s">類別</label><select id="s"><optgroup><option>甲</option></optgroup></select>
<fieldset><input type="checkbox" aria-label="同意"></fieldset>
<input type="text" placeholder="只有提示文字">
<a href="/home"><img src="${PIXEL}" alt="首頁"></a> <a href="/home">首頁</a>
<a href="/files/report.docx">下載報告</a>
<p class="small">中文,標點錯誤.後面還有字</p>
</main></body></html>`;

let browser = null;
try {
  browser = await chromium.launch({ headless: true });
} catch {
  browser = null;
}
const skip = browser ? false : "Chromium 無法啟動（請執行 npx playwright install chromium）";

after(async () => {
  if (browser) await browser.close();
});

async function withPage(html, fn) {
  const page = await browser.newPage();
  try {
    await page.setContent(html, { waitUntil: "load" });
    return await fn(page);
  } finally {
    await page.close();
  }
}

async function axeIds(html, level, extra = axeRulesForLevel(level)) {
  const scanner = new AccessibilityScanner({ wcagLevel: level, extraAxeRules: extra });
  return withPage(html, async (page) => {
    const r = await scanner.runAxe(page);
    return { ids: r.violations.map((v) => v.id), raw: r };
  });
}

describe("axe-core 本機注入與等級", { skip }, () => {
  test("注入 axe-core 4.14", async () => {
    const { raw } = await axeIds(GOOD_HTML, "AA");
    assert.match(raw.axeVersion, /^4\.14\./);
  });

  test("合法寫法（裝飾圖 alt=\"\"、label for、文字按鈕、aria-hidden svg）不被 axe 報", async () => {
    const { ids } = await axeIds(GOOD_HTML, "AA");
    assert.deepEqual(ids, ["color-contrast"]);
  });

  test("--level A 不報 AA 規則（color-contrast）", async () => {
    const { ids } = await axeIds(GOOD_HTML, "A");
    assert.deepEqual(ids, []);
  });

  test("axe 違規標上台灣檢測碼", async () => {
    const { raw } = await axeIds(BAD_HTML, "AA");
    const imageAlt = raw.violations.find((v) => v.id === "image-alt");
    assert.ok(imageAlt, "應偵測到 image-alt");
    const v = normalizeAxeViolation(imageAlt, { level: "AA" });
    assert.deepEqual(v.checkCodes, ["HM1110100C"]);
    assert.equal(v.wcag, "1.1.1");
  });
});

describe("115.05 自建檢查", { skip }, () => {
  const evaluator = new OfficialAccessibilityEvaluator();

  test("合法頁 AA 無違規", async () => {
    const r = await withPage(GOOD_HTML, (page) => evaluator.evaluate(page, "AA"));
    assert.deepEqual(r.violations.map((v) => v.code), []);
    assert.deepEqual(r.errors, []);
    assert.equal(r.components.form, true);
    assert.equal(r.components.media, false);
  });

  test("違規頁偵測到 axe 未涵蓋的檢測碼", async () => {
    const r = await withPage(BAD_HTML, (page) => evaluator.evaluate(page, "AA"));
    const codes = r.violations.map((v) => v.code).sort();
    assert.deepEqual(codes, [
      "CS2140401C",
      "HM1110106C",
      "HM1130103C",
      "HM1130104C",
      "HM1130105C",
      "HM1240400C",
      "ME1320200C",
    ]);
  });

  test("AAA 專屬檢測碼只在 --level AAA 執行", async () => {
    const aa = await withPage(GOOD_HTML, (page) => evaluator.evaluate(page, "AA"));
    const aaa = await withPage(
      GOOD_HTML.replace("</main>", '<a href="/x">連結</a></main>'),
      (page) => evaluator.evaluate(page, "AAA"),
    );
    assert.ok(!aa.violations.some((v) => v.code === "HM3240900C"));
    assert.ok(aaa.violations.some((v) => v.code === "HM3240900C"));
  });
});

describe("驗收慣例（ZH）誤報修正", { skip }, () => {
  test("ZH-02：網址、數字、英文句子不觸發；中文句中半形標點會觸發", async () => {
    const good = await withPage(GOOD_HTML, (page) => checkZH02Punctuation(page));
    assert.deepEqual(good.foundIssues, []);
    const bad = await withPage(BAD_HTML, (page) => checkZH02Punctuation(page));
    assert.equal(bad.foundIssues.length, 2);
  });

  test("ZH-06：認得 <label for>、包覆式 label，排除 hidden，文字按鈕不報", async () => {
    const r = await withPage(GOOD_HTML, (page) => checkZH06ScreenReaderCompatibility(page));
    assert.deepEqual(r.foundIssues, []);
  });

  test("ZH-06：真的沒名稱的欄位與按鈕仍會報", async () => {
    const r = await withPage(
      '<html><body><h1>x</h1><input type="text"><button></button></body></html>',
      (page) => checkZH06ScreenReaderCompatibility(page),
    );
    assert.deepEqual(r.foundIssues.map((i) => i.issue).sort(), ["按鈕缺少名稱", "表單缺少標籤"]);
  });

  test("ZH-03：有語音按鈕的驗證碼不報", async () => {
    const r = await withPage(
      '<html><body><img src="captcha.png" alt="驗證碼"><button>語音播放</button></body></html>',
      (page) => checkZH03CaptchaAccessibility(page),
    );
    assert.equal(r.violation, false);
  });

  test("ZH-04：type=date 與一般數字欄位不報，未標格式的日期文字欄位會報", async () => {
    const good = await withPage(
      '<html><body><input type="date" name="birth_date"><input type="number" name="qty"></body></html>',
      (page) => checkZH04FormatStandards(page),
    );
    assert.deepEqual(good.violations, []);
    const bad = await withPage(
      '<html><body><input type="text" name="start_date"></body></html>',
      (page) => checkZH04FormatStandards(page),
    );
    assert.equal(bad.violations.length, 1);
  });

  test("ZH-11：真實連結、button 與 addEventListener 不報；skip link 的 #main 不報", async () => {
    const r = await withPage(
      `<html><body><a href="#main">跳到主要內容</a><a href="/news">最新消息</a>
<button type="button" id="open">開啟</button><a href="https://example.com" target="_blank" rel="noopener noreferrer">外部（另開新視窗）</a>
<main id="main"></main><script>document.getElementById("open").addEventListener("click", () => {});</script></body></html>`,
      (page) => checkZH11InteractionCsp(page),
    );
    assert.deepEqual(r.foundIssues, []);
  });

  test("ZH-11：javascript: 網址、行內事件、導頁連結標成按鈕、href=\"#\" 都會報", async () => {
    const r = await withPage(
      `<html><body><a href="javascript:void(0)">展開</a><button onclick="go()">送出</button>
<a href="/news" role="button">最新消息</a><a href="#">更多</a></body></html>`,
      (page) => checkZH11InteractionCsp(page),
    );
    assert.deepEqual(
      r.foundIssues.map((i) => i.issue),
      [
        "使用 javascript: 網址",
        "使用行內事件屬性（onclick 等）",
        "導頁連結被標成按鈕（<a href> 加 role=\"button\"）",
        "以 href=\"#\" 充當按鈕",
      ],
    );
  });
});

describe("runScan 端對端（本機 HTTP）", { skip }, () => {
  let server;
  let base;
  const imageHits = [];

  before(async () => {
    server = http.createServer((req, res) => {
      if (req.url.endsWith(".png")) {
        imageHits.push(req.url);
        res.writeHead(200, { "content-type": "image/png" });
        res.end(Buffer.from(PIXEL.split(",")[1], "base64"));
        return;
      }
      const pages = {
        "/good": GOOD_HTML.replace("</main>", '<img src="/pic.png" alt=""></main>'),
        "/bad": BAD_HTML,
        "/no-axe": GOOD_HTML.replace(
          "<head>",
          "<head><script>Object.defineProperty(window,'axe',{value:undefined,writable:false});</script>",
        ),
      };
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      res.end(pages[req.url] || "<html></html>");
    });
    await new Promise((r) => server.listen(0, "127.0.0.1", r));
    base = `http://127.0.0.1:${server.address().port}`;
  });

  after(() => new Promise((r) => server.close(r)));

  test("A 與 AA 結果不同，報告標上檢測碼與驗收慣例分區", async () => {
    const a = await runScan({ url: `${base}/bad`, wcagLevel: "A" });
    const aa = await runScan({ url: `${base}/good`, wcagLevel: "AA" });
    const aOnGood = await runScan({ url: `${base}/good`, wcagLevel: "A" });
    assert.ok(a.success && aa.success && aOnGood.success);
    assert.equal(aa.data.axeVersion.startsWith("4.14"), true);
    assert.ok(aa.data.violations.some((v) => v.rule === "color-contrast"));
    assert.ok(!aOnGood.data.violations.some((v) => v.rule === "color-contrast"));
    assert.match(a.report, /HM1110100C｜WCAG 1\.1\.1/);
    assert.match(a.report, /驗收慣例（非 115\.05 條文）/);
    assert.match(a.report, /人工稽核項目/);
    assert.equal(a.data.manualAudit.level, "A");
  });

  test("--skip-images 在載入頁面前攔截圖片", async () => {
    imageHits.length = 0;
    await runScan({ url: `${base}/good`, skipImages: true, standard: "wcag" });
    assert.equal(imageHits.length, 0);
    await runScan({ url: `${base}/good`, standard: "wcag" });
    assert.ok(imageHits.length > 0);
  });

  test("axe 注入失敗時列入 failedSources，報告不像通過", async () => {
    const r = await runScan({ url: `${base}/no-axe`, standard: "wcag" });
    assert.ok(r.success);
    assert.equal(r.data.compliant, false);
    assert.ok(r.data.failedSources.some((f) => f.source === "axe"));
    assert.match(r.report, /無法判定/);
  });
});

describe("ZH 檢查只算可見元素", { skip }, () => {
  const sr = "position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap";

  test("ZH-06：display:none、零尺寸、hidden、aria-hidden 祖先的欄位與按鈕不報", async () => {
    const r = await withPage(
      `<html><body><h1>x</h1>
<select style="display:none"><option>a</option></select>
<input type="text" style="width:0;height:0;padding:0;border:0">
<div hidden><input type="text"></div>
<div aria-hidden="true"><input type="text"><button></button></div>
<div style="visibility:hidden"><input type="text"></div>
<table style="display:none"><tr><td>x</td></tr></table></body></html>`,
      (page) => checkZH06ScreenReaderCompatibility(page),
    );
    assert.deepEqual(r.foundIssues, []);
  });

  test("ZH-06：sr-only 視覺隱藏但可被朗讀的未命名欄位與按鈕仍會報", async () => {
    const r = await withPage(
      `<html><body><h1>x</h1><input type="text" style="${sr}"><button style="${sr}"></button></body></html>`,
      (page) => checkZH06ScreenReaderCompatibility(page),
    );
    assert.deepEqual(r.foundIssues.map((i) => i.issue).sort(), ["按鈕缺少名稱", "表單缺少標籤"]);
  });

  test("ZH-06：可見的未命名欄位仍會報，隱藏者不計入數量", async () => {
    const r = await withPage(
      '<html><body><h1>x</h1><input type="text"><input type="text" style="display:none"></body></html>',
      (page) => checkZH06ScreenReaderCompatibility(page),
    );
    const issue = r.foundIssues.find((i) => i.issue === "表單缺少標籤");
    assert.equal(issue.count, 1);
  });

  test("ZH-04：隱藏的日期欄位（含 type=hidden）不計入；可見者仍報", async () => {
    const hidden = await withPage(
      '<html><body><input type="hidden" name="start_date"><input type="text" name="end_date" style="display:none"></body></html>',
      (page) => checkZH04FormatStandards(page),
    );
    assert.deepEqual(hidden.violations, []);
    assert.equal(hidden.dateInputsFound, 0);
    const shown = await withPage(
      '<html><body><input type="text" name="end_date"></body></html>',
      (page) => checkZH04FormatStandards(page),
    );
    assert.equal(shown.violations.length, 1);
  });

  test("ZH-03：隱藏的驗證碼圖片不計入", async () => {
    const r = await withPage(
      '<html><body><img src="captcha.png" alt="驗證碼" style="display:none"></body></html>',
      (page) => checkZH03CaptchaAccessibility(page),
    );
    assert.equal(r.foundCaptchas, 0);
    assert.equal(r.violation, false);
  });
});

describe("CS2140401C 來源標示與規則數語意", { skip }, () => {
  let server;
  let base;

  before(async () => {
    server = http.createServer((req, res) => {
      const css = {
        "/own.css": ".used{font-size:12px}.ghost{font-size:13px}.zero{font-size:0px}.hov:hover{font-size:11px}",
        "/lib/vendor.css": ".v-used{font-size:14px}.v-ghost{font-size:15px}",
      };
      if (css[req.url.split("?")[0]]) {
        res.writeHead(200, { "content-type": "text/css" });
        res.end(css[req.url.split("?")[0]]);
        return;
      }
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      res.end(`<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><title>CSS</title>
<link rel="stylesheet" href="/own.css?v=1"><link rel="stylesheet" href="/lib/vendor.css"></head>
<body><main><h1>標題</h1><p class="used v-used hov zero">文字</p></main></body></html>`);
    });
    await new Promise((r) => server.listen(0, "127.0.0.1", r));
    base = `http://127.0.0.1:${server.address().port}`;
  });

  after(() => new Promise((r) => server.close(r)));

  test("origin、unused、分組條數、unit 與既有判定", async () => {
    const r = await runScan({ url: `${base}/`, standard: "tw" });
    assert.ok(r.success, r.error);
    const v = r.data.violations.find((x) => x.rule === "CS2140401C");
    assert.ok(v);
    assert.equal(v.unit, "rules");
    assert.equal(v.affectedCount, 6);
    const s = v.summary;
    assert.equal(s.total, 6);
    assert.equal(s.own, 4);
    assert.equal(s.thirdParty, 2);
    assert.equal(s.unused, 2);
    assert.equal(s.zero, 1);
    const own = s.bySheet.find((x) => x.sheet === `${base}/own.css`);
    const lib = s.bySheet.find((x) => x.sheet === `${base}/lib/vendor.css`);
    assert.deepEqual([own.origin, own.count, own.unused], ["own", 4, 1]);
    assert.deepEqual([lib.origin, lib.count, lib.unused], ["thirdParty", 2, 1]);
    const byName = Object.fromEntries(v.details.map((d) => [d.selector, d]));
    assert.equal(byName[".used"].unused, false);
    assert.equal(byName[".ghost"].unused, true);
    assert.equal(byName[".hov:hover"].unused, false);
    assert.equal(byName[".zero"].zero, true);
    assert.equal(byName[".v-ghost"].origin, "thirdParty");
    assert.equal(r.data.statistics.thirdParty, 2);
    assert.equal(r.data.compliant, false);
    assert.match(r.report, /6 條規則/);
    assert.match(r.report, /自有樣式表範例/);
    const json = JSON.parse(
      (await runScan({ url: `${base}/`, standard: "tw", format: "json" })).report,
    );
    const jv = json.violations.find((x) => x.rule === "CS2140401C");
    assert.equal(jv.unit, "rules");
    assert.equal(jv.affectedCount, 6);
    assert.equal(jv.nodes[0].origin, "own");
  });

  test("總違規數與修改前一致（只補資訊，不改判定）", async () => {
    const r = await runScan({ url: `${base}/`, standard: "tw" });
    const csViolations = r.data.violations.filter((x) => x.rule === "CS2140401C");
    assert.equal(csViolations.length, 1);
    assert.equal(r.data.statistics.total, r.data.violations.filter((x) => x.source !== "zh").length);
  });
});

describe("--ignore-https-errors（自簽憑證 https）", { skip }, () => {
  let server;
  let url;

  before(async () => {
    server = https.createServer(
      { key: fixture("self-signed-key.pem"), cert: fixture("self-signed-cert.pem") },
      (req, res) => {
        res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
        res.end(GOOD_HTML);
      },
    );
    await new Promise((r) => server.listen(0, "127.0.0.1", r));
    url = `https://127.0.0.1:${server.address().port}/`;
  });

  after(() => new Promise((r) => server.close(r)));

  test("預設遇到不受信任憑證即失敗，並提示可加旗標", async () => {
    const r = await runScan({ url, standard: "wcag" });
    assert.equal(r.success, false);
    assert.match(r.error, /--ignore-https-errors/);
  });

  test("加上 ignoreHttpsErrors 後可成功掃描", async () => {
    const r = await runScan({ url, standard: "wcag", ignoreHttpsErrors: true });
    assert.ok(r.success, r.error);
  });
});
