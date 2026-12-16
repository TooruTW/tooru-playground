/* capture 的 wait 設定：等非同步內容與載入遮罩（無瀏覽器時跳過） */

import { describe, test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import { chromium } from "playwright";
import { captureManifest } from "../scan/evidence/capture.js";
import { createManifest, saveManifest, loadManifest } from "../scan/evidence/manifest.js";

const HTML = `<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><title>非同步頁</title></head><body><main>
<div class="loading" style="position:fixed;inset:0;background:#888">載入中</div>
<section id="box"></section></main>
<script>setTimeout(() => {
  document.querySelector(".loading").remove();
  document.getElementById("box").innerHTML = '<h1 class="ready">載入完成的標題</h1>';
}, 2000);</script></body></html>`;

let browser = null;
try {
  browser = await chromium.launch({ headless: true });
} catch {
  browser = null;
}
const skip = browser ? false : "Chromium 無法啟動（請執行 npx playwright install chromium）";

describe("capture wait", { skip }, () => {
  let server;
  let baseUrl;
  let dir;

  before(async () => {
    server = http.createServer((_req, res) => {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      res.end(HTML);
    });
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}`;
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "a11y-wait-"));
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
    if (browser) await browser.close();
    fs.rmSync(dir, { recursive: true, force: true });
  });

  test("wait.selector 與 wait.hidden 讓擷取等到非同步內容與遮罩消失", async () => {
    const manifestPath = path.join(dir, "evidence.json");
    const manifest = createManifest({ mode: "improvement", project: "T", site: "T", scope: "front", date: "2026-11-04" });
    manifest.items = [
      { id: "01", title: "等待標題", kind: "structure", url: "/", selector: "h1.ready", wait: { selector: "h1.ready", hidden: ".loading" }, structure: { group: "g", before: "a", after: "b", count: 1 } },
      { id: "02", title: "遮罩消失後截圖", kind: "visual", url: "/", selector: "h1.ready", wait: { hidden: ".loading", selector: "h1.ready" } },
    ];
    saveManifest(manifestPath, manifest);
    await captureManifest({ manifestPath, phase: "before", baseUrl, browser, log: () => {} });
    const m = loadManifest(manifestPath);
    assert.match(m.items[0].ax.before, /載入完成的標題/, "等到標題出現才讀無障礙樹");
    assert.ok(fs.existsSync(path.join(dir, m.items[1].screenshots.before)), "遮罩消失後才能找到元素並截圖");
  });

  test("沒設 wait 時，立即查詢的元素尚未出現就會失敗而不是截到空畫面", async () => {
    const manifestPath = path.join(dir, "evidence2.json");
    const manifest = createManifest({ mode: "improvement", project: "T", site: "T", scope: "front", date: "2026-11-04" });
    manifest.items = [{ id: "03", title: "不等待", kind: "visual", url: "/", selector: "h1.ready", wait: { ms: 0 } }];
    saveManifest(manifestPath, manifest);
    const logs = [];
    await captureManifest({ manifestPath, phase: "before", baseUrl, browser, log: (l) => logs.push(l) }).catch(() => {});
    assert.ok(logs.some((l) => l.includes("找不到可見元素")), "元素未出現應明確報錯");
  });
});
