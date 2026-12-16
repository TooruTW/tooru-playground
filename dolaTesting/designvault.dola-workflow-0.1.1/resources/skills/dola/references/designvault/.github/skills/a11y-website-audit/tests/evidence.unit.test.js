/* 修復對照報告：對比計算、合併、escape、檔名與 manifest 驗證 */

import { describe, test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import {
  compositeLayers,
  contrastRatio,
  isLargeText,
  meetsContrast,
  mergeColorRows,
  parseColor,
  requiredRatio,
  safeHex,
} from "../scan/evidence/contrast.js";
import { escapeHtml, escapeWithCode } from "../scan/evidence/html.js";
import {
  checkManifest,
  createManifest,
  defaultOutDir,
  effectiveResult,
  inferState,
  safeName,
  screenshotNames,
  validateManifest,
} from "../scan/evidence/manifest.js";
import { buildImprovementView, buildReplyView } from "../scan/evidence/report.js";
import { renderWeb } from "../scan/evidence/templates/improvement.js";
import { padBox, resolveUrl } from "../scan/evidence/capture.js";

const CLI = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "bin", "a11y-evidence.js");
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) <= 0.01, `${actual} ≠ ${expected}`);

function tmpDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), "a11y-evidence-"));
}

describe("對比計算", () => {
  test("已知色碼對白底", () => {
    near(contrastRatio("#149F4D", "#FFF"), 3.44);
    near(contrastRatio("#0F7A3B", "#FFFFFF"), 5.43);
    near(contrastRatio("#DF9504", "#fff"), 2.49);
    near(contrastRatio("#9A6703", "#fff"), 4.87);
    near(contrastRatio("#000", "#fff"), 21);
  });
  test("rgba 前景先與背景合成", () => {
    near(contrastRatio("rgba(0, 0, 0, 0.5)", "#fff"), 3.98);
    assert.deepEqual(parseColor("rgb(255 0 0 / 50%)"), { r: 255, g: 0, b: 0, a: 0.5 });
  });
  test("背景層合成：半透明疊在白底", () => {
    const c = compositeLayers([{ r: 0, g: 0, b: 0, a: 0.5 }]);
    assert.equal(Math.round(c.r), 128);
  });
  test("large 判定：24px 或 18.66px 粗體", () => {
    assert.equal(isLargeText(24, 400), true);
    assert.equal(isLargeText(18.66, 700), true);
    assert.equal(isLargeText(18.66, 400), false);
    assert.equal(isLargeText(18, 700), false);
    assert.equal(isLargeText(16, "bold"), false);
  });
  test("門檻：一般 4.5，大字與非文字 3", () => {
    assert.equal(requiredRatio({}), 4.5);
    assert.equal(requiredRatio({ large: true }), 3);
    assert.equal(requiredRatio({ nonText: true }), 3);
  });
  test("判定用未進位的值（4.495 不算達 4.5）", () => {
    assert.equal(meetsContrast({ ratio: 4.5 }, {}), true);
    assert.equal(meetsContrast({ fg: "#767676", bg: "#FFFFFF", ratio: 4.54 }, {}), true);
    assert.equal(meetsContrast({ fg: "#777777", bg: "#FFFFFF", ratio: 4.48 }, {}), false);
  });
  test("safeHex 只接受 #RGB／#RRGGBB", () => {
    assert.equal(safeHex("#abc"), "#AABBCC");
    assert.equal(safeHex("red;background:url(x)"), null);
    assert.equal(safeHex("#12345"), null);
  });
});

describe("色彩表合併", () => {
  test("同一組前後色碼只列一列，name 取第一筆", () => {
    const side = (fg, bg, ratio) => ({ fg, bg, ratio });
    const rows = mergeColorRows([
      { id: "01", colors: [{ name: "橘字甲", before: side("#DF9504", "#FFFFFF", 2.49), after: side("#9A6703", "#FFFFFF", 4.87) }] },
      { id: "02", colors: [{ name: "橘字乙", before: side("#df9504", "#fff", 2.49), after: side("#9a6703", "#ffffff", 4.87) }] },
      { id: "03", colors: [{ name: "綠字", before: side("#149F4D", "#FFFFFF", 3.44), after: side("#0F7A3B", "#FFFFFF", 5.43) }] },
    ]);
    assert.equal(rows.length, 2);
    assert.equal(rows[0].name, "橘字甲");
    assert.deepEqual(rows[0].itemIds, ["01", "02"]);
  });
});

describe("HTML escape", () => {
  test("escapeHtml 處理五種字元", () => {
    assert.equal(escapeHtml(`<a href="x">'&'</a>`), "&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;");
  });
  test("白名單：<code> 保留，<script> 與帶屬性的 code 被 escape", () => {
    assert.equal(escapeWithCode('<code>title="另開新視窗"</code>'), '<code>title=&quot;另開新視窗&quot;</code>');
    assert.equal(escapeWithCode("<script>alert(1)</script>"), "&lt;script&gt;alert(1)&lt;/script&gt;");
    assert.equal(escapeWithCode('<code onclick="x">a</code>'), "&lt;code onclick=&quot;x&quot;&gt;a&lt;/code&gt;");
    assert.equal(escapeWithCode("<code>未關閉"), "&lt;code&gt;未關閉");
    assert.equal(escapeWithCode("<code><code>x</code></code>"), "&lt;code&gt;&lt;code&gt;x&lt;/code&gt;&lt;/code&gt;");
  });
  test("報告中使用者內容被 escape", () => {
    const dir = tmpDir();
    const m = createManifest({ mode: "improvement", project: "P", site: "<b>站</b>", scope: "front" });
    m.items = [
      { id: "01", title: "<img src=x onerror=alert(1)>", kind: "structure", structure: { group: "<script>x</script>", before: "<code>a</code>", after: "<em>b</em>", count: 2 } },
    ];
    const html = renderWeb(buildImprovementView(m, dir));
    assert.ok(!html.includes("<script>x"));
    assert.ok(!html.includes("<b>站</b>"));
    assert.ok(html.includes("<code>a</code>"));
    assert.ok(html.includes("&lt;em&gt;b&lt;/em&gt;"));
  });
});

describe("檔名與狀態", () => {
  test("檔名去「・」、空白與非法字元", () => {
    assert.equal(safeName("首頁・新知 與活動"), "首頁新知與活動");
    assert.equal(safeName('a/b\\c:d*e?f"g<h>i|j'), "abcdefghij");
    assert.deepEqual(screenshotNames({ id: "01", title: "首頁・新知與活動" }), {
      before: "screenshots/01-首頁新知與活動_修改前.png",
      after: "screenshots/01-首頁新知與活動_修改後.png",
      beforeFull: "screenshots/01-首頁新知與活動_修改前_full.png",
      afterFull: "screenshots/01-首頁新知與活動_修改後_full.png",
    });
  });
  test("依準則推定截圖狀態", () => {
    assert.equal(inferState({ wcag: "2.4.7" }), "focus");
    assert.equal(inferState({ wcag: "1.4.13" }), "hover");
    assert.equal(inferState({ wcag: "2.5.8" }), "target-size");
    assert.equal(inferState({ wcag: "1.4.10" }), "reflow-320");
    assert.equal(inferState({ wcag: "1.4.12" }), "text-spacing");
    assert.equal(inferState({ wcag: "1.4.3" }), "default");
    assert.equal(inferState({ checkCode: "TW-01" }), "focus");
    assert.equal(inferState({ trigger: ".btn" }), "expanded");
    assert.equal(inferState({ wcag: "2.4.7", state: "hover" }), "hover");
  });
  test("預設輸出目錄：reply 模式加 -reply", () => {
    const opts = { project: "Carbon", scope: "front", date: "2026-11-04" };
    assert.equal(path.basename(defaultOutDir("/p", opts)), "2026-11-04_Carbon-front");
    assert.equal(path.basename(defaultOutDir("/p", { ...opts, mode: "reply" })), "2026-11-04_Carbon-front-reply");
  });
  test("resolveUrl 保留 base 的子路徑", () => {
    assert.equal(resolveUrl("http://h/app", "/news"), "http://h/app/news");
    assert.equal(resolveUrl("http://h:8080/", "/"), "http://h:8080/");
  });
  test("padBox 加 padding 並夾在頁面範圍內", () => {
    assert.deepEqual(padBox({ x: 10, y: 10, width: 100, height: 20, docWidth: 120, docHeight: 1000 }, 24), { x: 0, y: 0, width: 120, height: 54 });
  });
});

describe("manifest 驗證與判定", () => {
  test("合法 skeleton 無錯誤", () => {
    assert.deepEqual(validateManifest(createManifest({ mode: "improvement", project: "P", scope: "front" })).errors, []);
    assert.deepEqual(validateManifest(createManifest({ mode: "reply", project: "P", scope: "all" })).errors, []);
  });
  test("錯誤欄位被擋下", () => {
    const m = createManifest({ mode: "improvement", project: "P", scope: "front" });
    m.items = [
      { id: "01", title: "a", kind: "visual", state: "blink" },
      { id: "01", title: "b", kind: "nope" },
      { id: "02", title: "c", kind: "color", colors: [{ before: { fg: "javascript:1" } }] },
      { id: "03", title: "d", kind: "visual", state: "expanded", url: "/", selector: ".x" },
    ];
    const { errors } = validateManifest(m);
    assert.ok(errors.some((e) => e.includes("state")));
    assert.ok(errors.some((e) => e.includes("重複")));
    assert.ok(errors.some((e) => e.includes("kind")));
    assert.ok(errors.some((e) => e.includes("色碼")));
    assert.ok(errors.some((e) => e.includes("trigger")));
    assert.ok(validateManifest({ version: 2 }).errors.length >= 2);
  });
  test("依修復類型應附截圖時提醒", () => {
    const m = createManifest({ mode: "improvement", project: "P", scope: "front" });
    m.items = [{ id: "01", title: "a", kind: "structure", fixType: "🎨", structure: {} }];
    assert.ok(validateManifest(m).warnings.some((w) => w.includes("應附截圖")));
  });
  test("visual 缺修改後截圖 → unknown，KPI 不計入色彩達標", () => {
    const dir = tmpDir();
    const m = createManifest({ mode: "improvement", project: "P", scope: "front" });
    m.items = [
      {
        id: "01", title: "橘字", kind: "visual", url: "/", selector: ".x", result: "pass",
        colors: [{ name: "橘", before: { fg: "#DF9504", bg: "#FFFFFF", ratio: 2.49 }, after: { fg: "#9A6703", bg: "#FFFFFF", ratio: 4.87 } }],
        screenshots: { before: "screenshots/a.png", after: "screenshots/missing.png" },
      },
    ];
    assert.equal(effectiveResult(m.items[0], dir), "unknown");
    const view = buildImprovementView(m, dir);
    assert.equal(view.kpi.find((k) => k.short === "組色彩達 AA").value, "0");
    assert.equal(view.kpi.find((k) => k.short === "無法判定").value, "1");
    assert.equal(view.kpi[0].value, "未統計");
    assert.match(view.kpiNote, /未提供 git 範圍/);
    assert.ok(renderWeb(view).includes("無法判定（缺修改後截圖）"));
    assert.equal(checkManifest(m, dir).length, 1);
    assert.equal(m.items[0].result, "unknown");
  });
  test("reply 客戶圖不存在時報錯", () => {
    const dir = tmpDir();
    const m = createManifest({ mode: "reply", project: "P", scope: "front" });
    m.reply = [{ id: "1", title: "首頁", clientImages: [{ caption: "簡報", src: path.join(dir, "none.png") }] }];
    assert.throws(() => buildReplyView(m, dir), /找不到客戶截圖/);
  });
});

describe("CLI", () => {
  test("init 建立 skeleton，重複執行需 --force；check 空清單通過", () => {
    const dir = path.join(tmpDir(), "out");
    const run = (...args) => spawnSync(process.execPath, [CLI, ...args], { encoding: "utf-8", timeout: 8000 });
    const r = run("init", "--out", dir, "--mode", "improvement", "--project", "Demo", "--site", "示範網", "--scope", "front");
    assert.equal(r.status, 0, r.stderr);
    const m = JSON.parse(fs.readFileSync(path.join(dir, "evidence.json"), "utf-8"));
    assert.equal(m.version, 1);
    assert.equal(m.project.site, "示範網");
    assert.ok(fs.existsSync(path.join(dir, "screenshots")));
    assert.notEqual(run("init", "--out", dir, "--mode", "improvement", "--project", "Demo", "--scope", "front").status, 0);
    assert.equal(run("check", "--manifest", path.join(dir, "evidence.json")).status, 0);
  });
  test("未知子指令與缺必要參數非零結束", () => {
    const run = (...args) => spawnSync(process.execPath, [CLI, ...args], { encoding: "utf-8", timeout: 8000 });
    assert.notEqual(run("nope").status, 0);
    assert.match(run("capture", "--phase", "before").stderr, /--manifest/);
    assert.match(run("init", "--mode", "x", "--project", "p", "--scope", "front").stderr, /--mode/);
  });
});
