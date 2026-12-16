/* 修復對照報告端對端：本機修改前／後站台 → capture → report → check（無瀏覽器時跳過） */

import { describe, test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { AccessibilityScanner } from "../scan/scanner.js";
import { captureManifest, shoot } from "../scan/evidence/capture.js";
import { buildReport } from "../scan/evidence/report.js";
import { createManifest, saveManifest, loadManifest } from "../scan/evidence/manifest.js";
import { mergeColorRows } from "../scan/evidence/contrast.js";
import { pngSize } from "../scan/evidence/html.js";

const CLI = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "bin", "a11y-evidence.js");

const page = (title, css, linkAttrs) => `<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><title>${title}</title>
<style>body{margin:0;padding:40px;font:16px/1.5 sans-serif;background:#fff;color:#222}
.news{width:400px;padding:12px;border:1px solid #ccc}
.news h2{font-size:16px;font-weight:400;margin:0}
#search{font-size:16px;padding:6px 12px;margin:24px 0;display:block}
.icon{display:inline-block;width:24px;height:24px}
.grow{display:inline-block;height:30px;background:#0F7A3B;color:#fff}
${css}</style></head><body><header><p>示範網站</p></header><main>
<section class="news"><h2>新知與活動</h2><p>內容</p></section>
<button id="search" type="button">搜尋</button>
<a class="icon" href="/x"${linkAttrs}><svg width="24" height="24" aria-hidden="true"><circle cx="12" cy="12" r="10"/></svg></a>
<div><span class="grow">放大的元素</span></div>
<div style="height:1200px"></div>
</main></body></html>`;

const BEFORE_HTML = page("修改前", ".news h2{color:#DF9504}#search:focus{outline:none}.grow{width:100px}", "");
const AFTER_HTML = page(
  "修改後",
  ".news h2{color:#9A6703}#search:focus{outline:none}#search:focus-visible{outline:3px solid #1b5fd1;outline-offset:2px}.grow{width:300px}",
  ' aria-label="首頁"',
);

let browser = null;
try {
  browser = await chromium.launch({ headless: true });
} catch {
  browser = null;
}
const skip = browser ? false : "Chromium 無法啟動（請執行 npx playwright install chromium）";

function serve(html) {
  return new Promise((resolve) => {
    const server = http.createServer((_req, res) => {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      res.end(html);
    });
    server.listen(0, "127.0.0.1", () => resolve({ server, url: `http://127.0.0.1:${server.address().port}` }));
  });
}

async function axeViolations(file) {
  const p = await browser.newPage();
  try {
    await p.setContent(fs.readFileSync(file, "utf-8"), { waitUntil: "load" });
    const scanner = new AccessibilityScanner({ wcagLevel: "AA" });
    const r = await scanner.runAxe(p);
    return r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
  } finally {
    await p.close();
  }
}

const quiet = () => {};
let beforeSite;
let afterSite;
let root;

before(async () => {
  if (!browser) return;
  beforeSite = await serve(BEFORE_HTML);
  afterSite = await serve(AFTER_HTML);
  root = fs.mkdtempSync(path.join(os.tmpdir(), "a11y-evidence-int-"));
});

after(async () => {
  beforeSite?.server.close();
  afterSite?.server.close();
  if (browser) await browser.close();
});

describe("改善對照：init → capture before／after → report → check", { skip }, () => {
  let dir;
  let manifestPath;

  before(async () => {
    dir = path.join(root, "improvement");
    fs.mkdirSync(dir, { recursive: true });
    manifestPath = path.join(dir, "evidence.json");
    const r = spawnSync(process.execPath, [CLI, "init", "--out", dir, "--mode", "improvement", "--project", "Demo", "--site", "示範網", "--scope", "front"], { encoding: "utf-8" });
    assert.equal(r.status, 0, r.stderr);
    const m = loadManifest(manifestPath);
    m.kpi = { filesChanged: 2, pagesChecked: 1, newIssues: 0 };
    m.items = [
      { id: "01", title: "首頁・新知與活動", note: "橘色標題", kind: "visual", fixType: "🎨", wcag: "1.4.3", url: "/", selector: ".news",
        colors: [{ name: "橘色標題", selector: ".news h2", sample: "新知與活動" }], result: "pass" },
      { id: "02", title: "首頁・搜尋按鈕焦點", kind: "visual", fixType: "🎨", wcag: "2.4.7", url: "/", selector: "#search", result: "pass" },
      { id: "03", title: "圖示連結名稱", kind: "structure", fixType: "🔧", wcag: "2.4.4", url: "/", selector: "a.icon",
        structure: { group: "連結名稱", before: "無名稱", after: '<code>aria-label="首頁"</code>', count: 1 }, result: "pass" },
      { id: "05", title: "放大元素", kind: "visual", fixType: "🏗️", wcag: "2.5.8", state: "default", url: "/", selector: ".grow", result: "pass" },
      { id: "04", title: "首頁標題色（同色組）", kind: "color", wcag: "1.4.3", url: "/", colors: [{ name: "重複色組", selector: ".news h2" }], result: "pass" },
    ];
    saveManifest(manifestPath, m);
    const b = await captureManifest({ manifestPath, phase: "before", baseUrl: beforeSite.url, envLabel: "修改前本機", commit: "aaa1111", browser, log: quiet });
    assert.deepEqual(b.failures, []);
    const a = await captureManifest({ manifestPath, phase: "after", baseUrl: afterSite.url, envLabel: "修改後本機", commit: "bbb2222", browser, log: quiet });
    assert.deepEqual(a.failures, []);
    await buildReport({ manifestPath, browser, log: quiet });
  });

  test("截圖成對存在且 PNG 尺寸相同", () => {
    const m = loadManifest(manifestPath);
    for (const id of ["01", "02"]) {
      const item = m.items.find((i) => i.id === id);
      for (const k of ["before", "after", "beforeFull", "afterFull"]) assert.ok(fs.existsSync(path.join(dir, item.screenshots[k])), `${id} ${k}`);
      const b = pngSize(fs.readFileSync(path.join(dir, item.screenshots.before)));
      const a = pngSize(fs.readFileSync(path.join(dir, item.screenshots.after)));
      assert.deepEqual(a, b);
      assert.ok(b.width < 2560 && b.height < 1600, "已依元素範圍裁切");
      assert.equal(b.width, item.crop.width * 2, "以 deviceScaleFactor 2 擷取");
    }
    assert.match(m.items[0].screenshots.before, /^screenshots\/01-首頁新知與活動_修改前\.png$/);
    assert.equal(m.environments.before.commit, "aaa1111");
    assert.equal(m.environments.after.label, "修改後本機");
  });

  test("修改後元素放大：前後同框且修改後包含完整元素", () => {
    const item = loadManifest(manifestPath).items.find((i) => i.id === "05");
    const b = pngSize(fs.readFileSync(path.join(dir, item.screenshots.before)));
    const a = pngSize(fs.readFileSync(path.join(dir, item.screenshots.after)));
    assert.deepEqual(a, b);
    assert.ok(item.crop.width >= 300 + 2 * 24, `crop 寬 ${item.crop.width} 應容納 300px 元素加 padding`);
    assert.equal(a.width, item.crop.width * 2);
    const web = fs.readFileSync(path.join(dir, "index.html"), "utf-8");
    assert.ok(web.includes(`width="${a.width}" height="${a.height}"`), "局部圖以 PNG 實際像素寬顯示，不超過擷取解析度");
  });

  test("色彩前後 ratio 正確且合併為一列", () => {
    const m = loadManifest(manifestPath);
    const c = m.items[0].colors[0];
    assert.equal(c.before.fg, "#DF9504");
    assert.equal(c.before.bg, "#FFFFFF");
    assert.equal(c.before.ratio, 2.49);
    assert.equal(c.after.fg, "#9A6703");
    assert.equal(c.after.ratio, 4.87);
    assert.equal(c.large, false);
    assert.equal(mergeColorRows(m.items).length, 1);
  });

  test("structure 項目記錄無障礙樹角色與名稱", () => {
    const ax = loadManifest(manifestPath).items[2].ax;
    assert.equal(ax.before, "link");
    assert.equal(ax.after, 'link "首頁"');
  });

  test("focus 狀態截圖與 default 不同", async () => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
    try {
      const common = { url: afterSite.url, selector: "#search", viewport: { width: 1280, height: 800 } };
      const d = await shoot(ctx, { ...common, state: "default", outFile: path.join(root, "focus-default.png") });
      const f = await shoot(ctx, { ...common, state: "focus", crop: d.crop, outFile: path.join(root, "focus-focus.png") });
      assert.deepEqual(pngSize(d.buffer), pngSize(f.buffer));
      assert.ok(!d.buffer.equals(f.buffer), "焦點外框應讓像素不同");
    } finally {
      await ctx.close();
    }
  });

  test("產出三個版本，A4 只有一個 .sheet 且不溢出", async () => {
    for (const f of ["index.html", "index_A4.html", "index_完整版.html"]) assert.ok(fs.existsSync(path.join(dir, f)), f);
    const a4 = fs.readFileSync(path.join(dir, "index_A4.html"), "utf-8");
    assert.equal((a4.match(/class="sheet"/g) || []).length, 1);
    const p = await browser.newPage();
    try {
      await p.setContent(a4, { waitUntil: "load" });
      const overflow = await p.evaluate(() => {
        const s = document.querySelector(".sheet");
        return s.scrollHeight - s.clientHeight;
      });
      assert.ok(overflow <= 1, `A4 溢出 ${overflow}px`);
    } finally {
      await p.close();
    }
    const web = fs.readFileSync(path.join(dir, "index.html"), "utf-8");
    assert.ok(web.includes("data:image/png;base64,"));
    assert.ok(web.includes('<code>aria-label=&quot;首頁&quot;</code>'));
    const full = fs.readFileSync(path.join(dir, "index_完整版.html"), "utf-8");
    assert.ok(full.includes("查看完整畫面"));
    assert.ok(full.includes("WCAG 2.4.7"));
  });

  test("報告本身以 axe（WCAG A／AA）掃描無違規", async () => {
    for (const f of ["index.html", "index_A4.html", "index_完整版.html"]) {
      assert.deepEqual(await axeViolations(path.join(dir, f)), [], f);
    }
  });

  test("刪掉修改後截圖：check 非零結束，report 顯示無法判定", async () => {
    const m = loadManifest(manifestPath);
    fs.rmSync(path.join(dir, m.items[1].screenshots.after));
    const r = spawnSync(process.execPath, [CLI, "check", "--manifest", manifestPath], { encoding: "utf-8" });
    assert.notEqual(r.status, 0);
    assert.match(r.stderr, /02 首頁・搜尋按鈕焦點/);
    assert.equal(loadManifest(manifestPath).items[1].result, "unknown");
    await buildReport({ manifestPath, variants: ["web"], browser, log: quiet });
    const web = fs.readFileSync(path.join(dir, "index.html"), "utf-8");
    assert.ok(web.includes("無法判定（缺修改後截圖）"));
    assert.match(web, /<b>1<\/b>項無法判定/);
  });
});

describe("提問回覆：客戶圖＋目前畫面", { skip }, () => {
  test("產出含 reply 行與兩欄圖的 index.html", async () => {
    const dir = path.join(root, "reply");
    fs.mkdirSync(dir, { recursive: true });
    const client = path.join(root, "client.png");
    await shoot(await browser.newContext(), { url: beforeSite.url, selector: "header", viewport: { width: 1280, height: 800 }, outFile: client });
    const manifestPath = path.join(dir, "evidence.json");
    const m = createManifest({ mode: "reply", project: "Demo", site: "示範網", scope: "front" });
    m.reply = [
      { id: "1", title: "首頁：新知標題", status: "標題改深橘 #9A6703", circled: "新知與活動", question: "對比度有達 4.5？", answer: "對比度：4.87 達 4.5",
        clientImages: [{ caption: "簡報", src: client }],
        current: [{ caption: "新知", url: "/", selector: ".news" }, { caption: "搜尋", url: "/", selector: "#search" }] },
    ];
    saveManifest(manifestPath, m);
    const { failures } = await captureManifest({ manifestPath, phase: "after", baseUrl: afterSite.url, browser, log: quiet });
    assert.deepEqual(failures, []);
    await buildReport({ manifestPath, browser, log: quiet });
    const html = fs.readFileSync(path.join(dir, "index.html"), "utf-8");
    assert.match(html, /<p class="reply"><b>圈選：新知與活動<\/b>/);
    assert.ok(html.includes('class="cols"'));
    assert.equal((html.match(/<img src="data:image\/png;base64,/g) || []).length, 3);
    assert.ok(html.includes('class="tag warn">標題改深橘 #9A6703'));
    assert.ok(html.includes("prefers-color-scheme:dark"));
    assert.deepEqual(await axeViolations(path.join(dir, "index.html")), []);
  });
});
