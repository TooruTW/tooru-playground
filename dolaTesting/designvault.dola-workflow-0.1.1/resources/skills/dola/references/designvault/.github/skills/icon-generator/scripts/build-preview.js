#!/usr/bin/env node
/**
 * build-preview.js
 *
 * 產出新 icon 與 Lucide 原生 icon 的對照預覽 HTML（單檔、可離線開啟）。
 * 每個 icon 顯示：像素格放大檢視、多尺寸、與參考 icon 並排、模糊測試、驗證結果、SVG 原始碼。
 *
 * Usage:
 *   node build-preview.js --icons <dir> --out <file.html> [--title <text>] [--lucide-dir <dir>]
 *
 * <dir> 內放新 icon 的 *.svg，可選 icons.json：
 *   [{ "name": "watering-can", "label": "澆水壺", "metaphor": "…", "refs": ["droplet", "sprout"] }]
 * 參考 icon 來源順序：--lucide-dir → node_modules/lucide-static/icons → jsDelivr（版本固定）。
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateFile, collectSvgFiles, parseSvg } from './validate-icon.js';

export const LUCIDE_VERSION = '1.57.0';
const BASE_REFS = ['circle', 'square'];

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 2) args[argv[i].replace(/^--/, '')] = argv[i + 1];
  return args;
}

async function loadLucide(name, lucideDir) {
  const dirs = [lucideDir, path.resolve('node_modules/lucide-static/icons')].filter(Boolean);
  for (const d of dirs) {
    const f = path.join(d, `${name}.svg`);
    if (fs.existsSync(f)) return fs.readFileSync(f, 'utf8');
  }
  const url = `https://cdn.jsdelivr.net/npm/lucide-static@${LUCIDE_VERSION}/icons/${name}.svg`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`找不到 Lucide icon「${name}」（${res.status} ${url}）：名稱可能拼錯；請到 lucide.dev 確認正確名稱`);
  return res.text();
}

/** 只取出子元素，重新包成乾淨的 inline svg */
export function innerOf(svgText) {
  const clean = svgText.replace(/<!--[\s\S]*?-->/g, '');
  const start = clean.indexOf('>', clean.indexOf('<svg')) + 1;
  return clean.slice(start, clean.lastIndexOf('</svg>')).trim();
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const icon = (inner, size, extra = '', strokeWidth = 2) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round" ${extra}>${inner}</svg>`;

function card(item, refs) {
  const { name, label, metaphor, inner, source, report } = item;
  const status = report.pass ? (report.warnings.length ? 'warn' : 'pass') : 'fail';
  const statusText = { pass: '通過', warn: '通過（有提示）', fail: '未通過' }[status];
  const strip = [...BASE_REFS, ...(item.refs || [])]
    .filter((r) => refs[r])
    .map((r) => `<figure>${icon(refs[r], 24)}<figcaption>${esc(r)}</figcaption></figure>`)
    .join('');
  const stripNew = `<figure class="is-new">${icon(inner, 24)}<figcaption>${esc(name)}</figcaption></figure>`;
  const m = report.metrics;
  const issues = [
    ...report.errors.map((e) => `<li class="err">${esc(e)}</li>`),
    ...report.warnings.map((w) => `<li class="wrn">${esc(w)}</li>`),
  ].join('');
  return `
<article class="card" id="${esc(name)}">
  <header class="card-head">
    <div>
      <h2>${esc(name)}</h2>
      ${label ? `<p class="label">${esc(label)}</p>` : ''}
    </div>
    <span class="badge ${status}">${statusText}</span>
  </header>
  ${metaphor ? `<p class="metaphor">${esc(metaphor)}</p>` : ''}
  <div class="card-body">
    <div class="grid-view" aria-label="${esc(name)} 放大 8 倍的像素格檢視">
      ${icon(inner, 192, 'class="g-icon"')}
      ${icon(inner, 192, 'class="g-keyline"', 0.12)}
    </div>
    <div class="side">
      <div class="sizes">
        ${[16, 20, 24, 32, 48].map((s) => `<figure>${icon(inner, s)}<figcaption>${s}</figcaption></figure>`).join('')}
      </div>
      <p class="hint">與 Lucide 並排（24px）</p>
      <div class="strip">${strip}${stripNew}</div>
      <p class="hint">模糊測試：新 icon 不應明顯比鄰居更深或更淺</p>
      <div class="strip blur" aria-hidden="true">${strip}${stripNew}</div>
      ${m ? `<dl class="metrics">
        <div><dt>元素數</dt><dd>${m.elements}</dd></div>
        <div><dt>筆畫總長</dt><dd>${m.strokeLength}</dd></div>
        <div><dt>bbox</dt><dd>${m.bbox.minX},${m.bbox.minY} – ${m.bbox.maxX},${m.bbox.maxY}</dd></div>
      </dl>` : ''}
      ${issues ? `<ul class="issues">${issues}</ul>` : '<p class="ok">自動檢查全部通過；仍須人工確認 2px 間距、視覺重量與光學置中。</p>'}
    </div>
  </div>
  <details><summary>SVG 原始碼</summary><pre><code>${esc(source.trim())}</code></pre></details>
</article>`;
}

export function renderHtml({ title, items, refs }) {
  const counts = { pass: 0, warn: 0, fail: 0 };
  for (const it of items) counts[it.report.pass ? (it.report.warnings.length ? 'warn' : 'pass') : 'fail'] += 1;
  const demo = items
    .map((it) => `<button type="button">${icon(it.inner, 16)}<span>${esc(it.label || it.name)}</span></button>`)
    .join('');
  const list = items
    .map((it) => `<li>${icon(it.inner, 20)}<span>${esc(it.label || it.name)}</span><code>${esc(it.name)}</code></li>`)
    .join('');
  return `<!doctype html>
<html lang="zh-Hant">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<style>
:root {
  --bg: #f7f7f5; --surface: #ffffff; --text: #1c1c1a; --muted: #6b6b66; --line: #e3e3de;
  --grid: #ecece7; --grid-strong: #d6d6cf; --safe: rgba(214, 64, 64, .10); --accent: #d6402f;
  --pass: #1f7a4d; --pass-bg: #e3f3ea; --warn: #8a5a00; --warn-bg: #fbf0d6; --fail: #b3261e; --fail-bg: #fbe4e2;
}
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) {
    --bg: #161615; --surface: #1f1f1e; --text: #edede9; --muted: #a3a39c; --line: #33332f;
    --grid: #2a2a27; --grid-strong: #3a3a36; --safe: rgba(255, 110, 100, .12); --accent: #ff7a6b;
    --pass: #7fd3a5; --pass-bg: #173326; --warn: #f0c46b; --warn-bg: #3a2e12; --fail: #ff8f86; --fail-bg: #3d1a18;
  }
}
:root[data-theme="dark"] {
  --bg: #161615; --surface: #1f1f1e; --text: #edede9; --muted: #a3a39c; --line: #33332f;
  --grid: #2a2a27; --grid-strong: #3a3a36; --safe: rgba(255, 110, 100, .12); --accent: #ff7a6b;
  --pass: #7fd3a5; --pass-bg: #173326; --warn: #f0c46b; --warn-bg: #3a2e12; --fail: #ff8f86; --fail-bg: #3d1a18;
}
* { box-sizing: border-box; }
body { margin: 0; background: var(--bg); color: var(--text); font: 15px/1.6 "Noto Sans TC", system-ui, sans-serif; }
main { max-width: 1040px; margin: 0 auto; padding: 32px 16px 64px; }
h1 { font-size: 24px; margin: 0 0 4px; }
.lede { color: var(--muted); margin: 0 0 16px; }
.summary { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; margin-bottom: 24px; }
.toggle { margin-left: auto; border: 1px solid var(--line); background: var(--surface); color: var(--text); border-radius: 8px; padding: 6px 12px; cursor: pointer; font: inherit; }
.badge { font-size: 13px; padding: 2px 10px; border-radius: 999px; white-space: nowrap; }
.badge.pass { color: var(--pass); background: var(--pass-bg); }
.badge.warn { color: var(--warn); background: var(--warn-bg); }
.badge.fail { color: var(--fail); background: var(--fail-bg); }
.card { background: var(--surface); border: 1px solid var(--line); border-radius: 12px; padding: 20px; margin-bottom: 20px; }
.card-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; }
.card-head h2 { font: 600 18px/1.3 ui-monospace, "Cascadia Code", monospace; margin: 0; }
.label { margin: 2px 0 0; color: var(--muted); }
.metaphor { margin: 8px 0 0; font-size: 14px; color: var(--muted); }
.card-body { display: flex; gap: 24px; margin-top: 16px; flex-wrap: wrap; }
.grid-view { position: relative; width: 194px; height: 194px; flex: none; border: 1px solid var(--grid-strong);
  background-color: var(--surface);
  background-image: linear-gradient(to right, var(--grid) 1px, transparent 1px), linear-gradient(to bottom, var(--grid) 1px, transparent 1px);
  background-size: 8px 8px;
  box-shadow: inset 0 0 0 8px var(--safe); }
.grid-view::after { content: ""; position: absolute; inset: 8px; outline: 1px dashed var(--accent); opacity: .45; pointer-events: none; }
.grid-view svg { position: absolute; inset: 0; }
.g-icon { color: var(--text); opacity: .22; }
.g-keyline { color: var(--accent); }
.side { flex: 1; min-width: 260px; }
.sizes, .strip { display: flex; gap: 16px; align-items: flex-end; flex-wrap: wrap; }
figure { margin: 0; display: flex; flex-direction: column; align-items: center; gap: 4px; }
figcaption { font-size: 11px; color: var(--muted); font-family: ui-monospace, monospace; }
.strip { padding: 12px; border: 1px solid var(--line); border-radius: 8px; }
.strip .is-new svg { color: var(--accent); }
.strip.blur svg { filter: blur(1.6px); }
.strip.blur .is-new svg { color: var(--text); }
.hint { font-size: 12px; color: var(--muted); margin: 14px 0 6px; }
.metrics { display: flex; gap: 16px; flex-wrap: wrap; margin: 14px 0 0; font-size: 13px; }
.metrics div { display: flex; gap: 6px; }
.metrics dt { color: var(--muted); }
.metrics dd { margin: 0; font-family: ui-monospace, monospace; }
.issues { margin: 12px 0 0; padding-left: 18px; font-size: 13px; }
.issues .err { color: var(--fail); }
.issues .wrn { color: var(--warn); }
.ok { font-size: 13px; color: var(--pass); margin: 12px 0 0; }
details { margin-top: 16px; }
summary { cursor: pointer; color: var(--muted); font-size: 13px; }
pre { overflow-x: auto; background: var(--bg); border: 1px solid var(--line); border-radius: 8px; padding: 12px; font-size: 12px; }
.overview { display: flex; flex-wrap: wrap; gap: 12px; margin-bottom: 24px; }
.overview a { color: inherit; text-decoration: none; background: var(--surface); border: 1px solid var(--line); border-radius: 12px; padding: 16px 12px 10px; min-width: 112px; }
.overview a:hover { border-color: var(--accent); }
.ov-row { display: flex; gap: 10px; align-items: flex-end; margin-top: 8px; }
.context { background: var(--surface); border: 1px solid var(--line); border-radius: 12px; padding: 20px; margin-top: 32px; }
.context h2 { font-size: 18px; margin: 0 0 12px; }
.buttons { display: flex; gap: 8px; flex-wrap: wrap; }
.buttons button { display: inline-flex; align-items: center; gap: 6px; border: 1px solid var(--line); background: var(--bg); color: var(--text); border-radius: 8px; padding: 6px 12px; font: inherit; font-size: 14px; }
.list { list-style: none; padding: 0; margin: 16px 0 0; }
.list li { display: flex; align-items: center; gap: 12px; padding: 8px 0; border-top: 1px solid var(--line); }
.list code { margin-left: auto; color: var(--muted); font-size: 12px; }
</style>
</head>
<body>
<main>
  <h1>${esc(title)}</h1>
  <p class="lede">新 icon 以強調色標示，與 Lucide ${LUCIDE_VERSION} 原生 icon 並排比較。放大圖的淡紅色外框是 1px 安全區，紅色細線是路徑中心線。</p>
  <div class="summary">
    <span class="badge pass">通過 ${counts.pass}</span>
    <span class="badge warn">有提示 ${counts.warn}</span>
    <span class="badge fail">未通過 ${counts.fail}</span>
    <button class="toggle" type="button" id="theme">切換深淺色</button>
  </div>
  <section class="overview" aria-label="總覽">
    ${items.map((it) => `<a href="#${esc(it.name)}"><figure>${icon(it.inner, 48)}<div class="ov-row">${icon(it.inner, 24)}${icon(it.inner, 16)}</div><figcaption>${esc(it.name)}</figcaption></figure></a>`).join('')}
  </section>
  ${items.map((it) => card(it, refs)).join('')}
  <section class="context">
    <h2>放進介面裡看</h2>
    <div class="buttons">${demo}</div>
    <ul class="list">${list}</ul>
  </section>
</main>
<script>
document.getElementById('theme').addEventListener('click', () => {
  const root = document.documentElement;
  const dark = root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  root.dataset.theme = dark ? 'light' : 'dark';
});
</script>
</body>
</html>`;
}

export async function buildPreview({ iconsDir, out, title = 'icon-generator 對照預覽', lucideDir }) {
  const manifestPath = path.join(iconsDir, 'icons.json');
  const manifest = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, 'utf8')) : [];
  const meta = new Map(manifest.map((m) => [m.name, m]));
  const items = collectSvgFiles([iconsDir]).map((file) => {
    const name = path.basename(file, '.svg');
    const source = fs.readFileSync(file, 'utf8');
    if (!parseSvg(source)) throw new Error(`${file} 不是有效 SVG：找不到 <svg> 根元素；請先用 validate-icon.js 檢查`);
    return { name, source, inner: innerOf(source), report: validateFile(file), ...(meta.get(name) || {}) };
  });
  if (!items.length) throw new Error(`${iconsDir} 內沒有 .svg：路徑可能錯誤；請確認 --icons 指向放 icon 的資料夾`);
  const refNames = new Set([...BASE_REFS, ...items.flatMap((it) => it.refs || [])]);
  const refs = {};
  for (const r of refNames) refs[r] = innerOf(await loadLucide(r, lucideDir));
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  fs.writeFileSync(out, renderHtml({ title, items, refs }));
  return { out, count: items.length, failed: items.filter((it) => !it.report.pass).map((it) => it.name) };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const args = parseArgs(process.argv.slice(2));
  if (!args.icons || !args.out) {
    console.error('用法：node build-preview.js --icons <dir> --out <file.html> [--title <text>] [--lucide-dir <dir>]');
    process.exit(2);
  }
  buildPreview({ iconsDir: args.icons, out: args.out, title: args.title, lucideDir: args['lucide-dir'] })
    .then((r) => console.log(JSON.stringify(r)))
    .catch((err) => {
      console.error(err.message);
      process.exit(1);
    });
}
