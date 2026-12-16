/* 改善對照版型：網頁版、A4 單頁、完整版 */

import { escapeHtml as e } from "../html.js";
import {
  FONT,
  STATE_LABEL,
  colorFocus,
  colorRowTh,
  ratioTag,
  resultTag,
  shotFigure,
  sourceNote,
  structureCells,
  swatch,
} from "./shared.js";

const BASE_VARS = `--green:#0f7a3b;--green-dark:#0b5c2c;--soft:#e6f3ea;--ink:#1e322f;--muted:#495057;--line:#d5dbd8;--bg:#f6f8f7;--bad:#a1262f;--bad-soft:#fbeaec;--ok:#0b6b34;--ok-soft:#e3f3e8;--warn:#7a4f00;--warn-soft:#fff3d6`;

const TAG_CSS = `.tag{display:inline-block;font-weight:700;border-radius:99px;white-space:nowrap}
.tag.bad{background:var(--bad-soft);color:var(--bad);border:1px solid #f0c4c9}
.tag.ok{background:var(--ok-soft);color:var(--ok);border:1px solid #b8dfc5}
.tag.warn{background:var(--warn-soft);color:var(--warn);border:1px solid #f0d58e}`;

const SKIP_CSS = `.skip{position:absolute;left:-999px;top:0;background:#fff;color:var(--ink);padding:.5rem 1rem;z-index:10}
.skip:focus{left:8px;top:8px}
:focus-visible{outline:3px solid #1b5fd1;outline-offset:2px}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}`;

function head(title, css) {
  return `<!doctype html>
<html lang="zh-Hant-TW">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${e(title)}</title>
<style>
${css}
</style>
</head>`;
}

function structureTable(rows, caption) {
  if (!rows.length) return `<p class="foot">本次沒有結構與語意修正項目。</p>`;
  return `<div class="tw"><table>
    <caption>${e(caption)}</caption>
    <thead><tr><th scope="col">項目</th><th scope="col">修改前</th><th scope="col">修改後</th><th scope="col">範圍</th></tr></thead>
    <tbody>
${rows.map((r) => `        <tr><th scope="row">${e(r.group)}</th>${structureCells(r)}</tr>`).join("\n")}
    </tbody>
  </table></div>`;
}

function colorTable(rows, caption, { sample = true, block = false, short = false } = {}) {
  if (!rows.length) return `<p class="foot">本次沒有色彩對比修正項目。</p>`;
  return `<div class="tw"><table>
    <caption>${e(caption)}</caption>
    <thead><tr><th scope="col">項目</th><th scope="col">修改前</th><th scope="col">修改後</th><th scope="col">對比</th></tr></thead>
    <tbody>
${rows
  .map((r) => {
    const f = colorFocus(r);
    return `        <tr>${colorRowTh(r, { short })}<td>${swatch(r.before, f, { withSample: sample, sample: r.sample, block })}</td><td>${swatch(r.after, f, { withSample: sample, sample: r.sample, block })}</td><td class="r">${ratioTag(r.before, r.beforeOk)} → ${ratioTag(r.after, r.afterOk, r.unknown)}</td></tr>`;
  })
  .join("\n")}
    </tbody>
  </table></div>`;
}

function fullDims(p) {
  return p.fullWidth ? ` width="${p.fullWidth}" height="${p.fullHeight}"` : "";
}

function kpiNote(view, cls = "kpi-note") {
  return view.kpiNote ? `<p class="${cls}">${e(view.kpiNote)}</p>` : "";
}

function kpiList(view) {
  return view.kpi.map((k) => `<li><b>${e(k.value)}</b>${e(k.label)}</li>`).join("\n      ");
}

/* 網頁版 index.html */
export function renderWeb(view) {
  const css = `:root{${BASE_VARS}}
*{box-sizing:border-box}
body{margin:0;font-family:${FONT};color:var(--ink);background:var(--bg);line-height:1.6}
${SKIP_CSS}
.wrap{max-width:1100px;margin:0 auto;padding:0 1rem}
header{background:linear-gradient(135deg,var(--green-dark),var(--green));background-color:var(--green-dark);color:#fff;padding:1.6rem 0 1.8rem}
header h1{margin:0 0 .3rem;font-size:clamp(1.4rem,3.2vw,2rem)}
header p{margin:0;font-size:.95rem}
.kpi{display:flex;flex-wrap:wrap;gap:.6rem;margin:1.1rem 0 0;padding:0;list-style:none}
.kpi li{background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.35);border-radius:10px;padding:.35rem .9rem;font-size:.95rem}
.kpi b{font-size:1.25rem;margin-right:.25rem}
header p.kpi-note{margin:.5rem 0 0;font-size:.8rem}
main{padding:1.4rem 0 3rem}
section{margin:0 0 1.8rem}
h2{font-size:1.2rem;margin:0 0 .5rem;padding-left:.6rem;border-left:5px solid var(--green)}
.tw{overflow-x:auto;background:#fff;border:1px solid var(--line);border-radius:12px}
table{border-collapse:collapse;width:100%;min-width:640px;font-size:.93rem}
caption{position:absolute;left:-999px}
th,td{padding:.5rem .75rem;border-top:1px solid var(--line);text-align:left;vertical-align:middle}
thead th{background:var(--soft);border-top:0;font-size:.9rem}
tbody th{font-weight:600;width:24%}
tbody th small{font-weight:400;color:var(--muted)}
td.r{white-space:nowrap}
code{font-family:Consolas,"Courier New",monospace;font-size:.82rem;background:#f1f4f2;padding:.05rem .35rem;border-radius:4px}
${TAG_CSS}
.tag{font-size:.78rem;padding:.02rem .5rem}
.chip{display:inline-block;width:1.1rem;height:1.1rem;border-radius:4px;border:1px solid rgba(0,0,0,.25);vertical-align:-.2rem;margin-right:.3rem}
.sample{display:inline-block;vertical-align:middle;border-radius:6px;margin-left:.2rem;border:1px solid rgba(0,0,0,.08)}
.pairs{display:grid;grid-template-columns:1fr;gap:.8rem}
.pair{background:#fff;border:1px solid var(--line);border-radius:12px;padding:.7rem .8rem}
.pair h3{margin:0 0 .4rem;font-size:.98rem}
.pair small{font-weight:400;color:var(--muted);margin-left:.5rem;font-size:.82rem}
.pg{display:grid;grid-template-columns:1fr 1fr;gap:.6rem}
.pg figure{margin:0}
.pg .tag{margin-bottom:.25rem}
.cut{display:block;max-width:100%;height:auto;border:1px solid var(--line);border-radius:8px;background:#fff}
.missing{display:flex;align-items:center;justify-content:center;min-height:6rem;border:1px dashed #c9a227;border-radius:8px;background:var(--warn-soft);color:var(--warn);font-weight:700;padding:1rem;text-align:center}
.foot{color:var(--muted);font-size:.85rem;margin:.5rem 0 0}
footer{border-top:1px solid var(--line);padding:.9rem 0 2rem;color:var(--muted);font-size:.85rem}
@media (max-width:520px){.pg{grid-template-columns:1fr}}
@media print{.skip{display:none}body{background:#fff}header{background:#fff;color:#000;padding:.5rem 0}.kpi li{border-color:#999;background:#fff}.pair{break-inside:avoid}}`;

  const pairs = view.pairs
    .map(
      (p) => `    <article class="pair" aria-labelledby="p-${e(p.anchor)}">
      <h3 id="p-${e(p.anchor)}">${e(p.title)}${resultTag(p)}${p.note ? `<small>${e(p.note)}</small>` : ""}</h3>
      <div class="pg">
        ${shotFigure(p, "before")}
        ${shotFigure(p, "after")}
      </div>
    </article>`,
    )
    .join("\n\n");

  return `${head(view.title, css)}
<body>
<a class="skip" href="#main">跳到主要內容</a>
<header>
  <div class="wrap">
    <h1>${e(view.heading)}</h1>
    <p>${e(view.metaLine)}</p>
    <ul class="kpi" aria-label="成果摘要">
      ${kpiList(view)}
    </ul>
    ${kpiNote(view)}
  </div>
</header>
<main id="main"><div class="wrap">

<section aria-labelledby="h-structure">
  <h2 id="h-structure">一、結構與語意修正</h2>
  ${structureTable(view.structureRows, "結構與語意修正對照")}
</section>

<section aria-labelledby="h-contrast">
  <h2 id="h-contrast">二、色彩對比（一般文字需 4.5 : 1，大字與非文字元件 3 : 1）</h2>
  ${colorTable(view.colorRows, "色彩對比修改前後對照")}
</section>

<section aria-labelledby="h-visual">
  <h2 id="h-visual">三、畫面對照（真實截圖）</h2>
  ${view.pairs.length ? `<div class="pairs">\n${pairs}\n  </div>` : `<p class="foot">本次沒有需要截圖的項目。</p>`}
  <p class="foot">${sourceNote(view)}</p>
</section>

</div></main>
<footer><div class="wrap">${e(view.footer)}</div></footer>
</body>
</html>
`;
}

/* A4 單頁版：limits 控制放入的畫面對照組數與表格列數 */
export function renderA4(view, limits = {}) {
  const nPairs = limits.pairs ?? view.pairs.length;
  const nStruct = limits.structRows ?? view.structureRows.length;
  const nColor = limits.colorRows ?? view.colorRows.length;
  const pairs = view.pairs.slice(0, nPairs);
  const hidden = [];
  if (nStruct < view.structureRows.length) hidden.push(`結構 ${view.structureRows.length - nStruct} 列`);
  if (nColor < view.colorRows.length) hidden.push(`色彩 ${view.colorRows.length - nColor} 列`);
  if (nPairs < view.pairs.length) hidden.push(`畫面對照 ${view.pairs.length - nPairs} 組`);

  const css = `@page{size:A4 portrait;margin:0}
:root{${BASE_VARS};--line:#cfd6d2}
*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}
html,body{margin:0}
body{font-family:${FONT};color:var(--ink);background:#c9d1cd;line-height:1.4;font-size:11px}
${SKIP_CSS}
.sheet{width:210mm;height:297mm;margin:10px auto;padding:8mm 9mm 6mm;background:#fff;box-shadow:0 4px 18px rgba(0,0,0,.25);display:flex;flex-direction:column;gap:3.2mm;overflow:hidden}
.sheet>*{flex:none}
header{background:linear-gradient(135deg,var(--green-dark),var(--green));background-color:var(--green-dark);color:#fff;border-radius:8px;padding:3.5mm 5mm;display:flex;justify-content:space-between;align-items:center;gap:6mm}
header h1{margin:0;font-size:19px;line-height:1.25}
header p{margin:1mm 0 0;font-size:10px}
.kpi{display:flex;gap:2mm;flex:none;margin:0;padding:0;list-style:none}
.kpi li{background:rgba(255,255,255,.16);border:1px solid rgba(255,255,255,.4);border-radius:7px;padding:1.2mm 2.6mm;text-align:center;line-height:1.15;min-width:16mm}
.kpi b{display:block;font-size:15px}
.kpi span{font-size:8.5px}
header p.kpi-note{margin:1mm 0 0;font-size:8.5px}
h2{margin:0 0 1.5mm;font-size:13px;padding-left:2mm;border-left:3.5px solid var(--green)}
.cols{display:grid;grid-template-columns:1fr 1fr;gap:3.5mm}
table{border-collapse:collapse;width:100%;font-size:10.2px}
caption{position:absolute;left:-999px}
th,td{padding:1.7mm 1.9mm;border-top:1px solid var(--line);text-align:left;vertical-align:middle}
thead th{background:var(--soft);border-top:0;font-size:9.8px}
tbody th{font-weight:600;width:25%}
tbody th small{font-weight:400}
td.r{white-space:nowrap}
.tw{border:1px solid var(--line);border-radius:6px;overflow:hidden}
code{font-family:Consolas,"Courier New",monospace;font-size:9.2px;background:#f1f4f2;padding:0 .8mm;border-radius:3px}
.chip{display:inline-block;width:3mm;height:3mm;border-radius:2px;border:1px solid rgba(0,0,0,.3);vertical-align:-.6mm;margin-right:1mm}
${TAG_CSS}
.tag{font-size:9.2px;padding:0 1.5mm}
.grid{display:grid;grid-template-columns:repeat(12,1fr);gap:2.8mm;align-items:start}
.pair{border:1px solid var(--line);border-radius:6px;padding:1.8mm;margin:0}
.pt{font-size:10px;font-weight:700;margin:0 0 1.2mm}
.row{display:flex;gap:1mm;align-items:center;margin:0 0 1mm}
.row:last-child{margin-bottom:0}
.lb{flex:none;font-size:8px;font-weight:700;padding:.2mm 1mm;border-radius:3px}
.lb.b{background:var(--bad-soft);color:var(--bad)}
.lb.a{background:var(--ok-soft);color:var(--ok)}
.row figure{margin:0;flex:1;min-width:0}
.cut{display:block;max-width:100%;height:auto;border:1px solid var(--line);border-radius:3px}
.missing{border:1px dashed #c9a227;border-radius:3px;background:var(--warn-soft);color:var(--warn);font-weight:700;padding:2mm;text-align:center}
.note{font-size:8.5px;color:var(--muted);margin:auto 0 0}
@media print{body{background:#fff}.sheet{margin:0;box-shadow:none}.skip{display:none}}`;

  const pairHtml = pairs
    .map((p) => {
      const span = p.width && p.height && p.width / p.height >= 2.5 ? 6 : 4;
      const fig = (side) => shotFigure(p, side, { tag: false });
      return `      <div class="pair" style="grid-column:span ${span}">
        <h3 class="pt">${e(p.title)}${resultTag(p)}</h3>
        <div class="row"><span class="lb b" aria-hidden="true">前</span>${fig("before")}</div>
        <div class="row"><span class="lb a" aria-hidden="true">後</span>${fig("after")}</div>
      </div>`;
    })
    .join("\n");

  const kpi = view.kpi.map((k) => `<li><b>${e(k.value)}</b><span>${e(k.short)}</span></li>`).join("");
  const env = view.env;
  const pairsTitle = `畫面對照（前＝${env.before?.label || "修改前"}，後＝${env.after?.label || "修改後"}）`;

  return `${head(`${view.title}（A4）`, css)}
<body>
<a class="skip" href="#main">跳到主要內容</a>
<main class="sheet" id="main">
  <header>
    <div>
      <h1>${e(view.heading)}</h1>
      <p>${e(view.metaLine)}</p>
      ${kpiNote(view)}
    </div>
    <ul class="kpi" aria-label="成果摘要">${kpi}</ul>
  </header>

  <div class="cols">
    <section aria-labelledby="s1">
      <h2 id="s1">結構與語意</h2>
      ${structureTable(view.structureRows.slice(0, nStruct), "結構與語意修正對照")}
    </section>
    <section aria-labelledby="s2">
      <h2 id="s2">色彩對比（需 4.5：1，大字 3：1）</h2>
      ${colorTable(view.colorRows.slice(0, nColor), "色彩對比修改前後對照", { sample: false, short: true })}
    </section>
  </div>
${
  pairs.length
    ? `
  <section aria-labelledby="s3">
    <h2 id="s3">${e(pairsTitle)}</h2>
    <div class="grid">
${pairHtml}
    </div>
  </section>`
    : ""
}
  <p class="note">${hidden.length ? `另有${e(hidden.join("、"))}未列入本頁，完整內容見網頁版。` : ""}${e(view.footer)}</p>
</main>
</body>
</html>
`;
}

/* 完整版 index_完整版.html */
export function renderFull(view) {
  const css = `:root{${BASE_VARS};--card:#fff}
*{box-sizing:border-box}
html{scroll-behavior:smooth}
body{margin:0;font-family:${FONT};color:var(--ink);background:var(--bg);line-height:1.75;font-size:1rem}
a{color:var(--green)}
${SKIP_CSS}
header.hero{background:linear-gradient(135deg,var(--green-dark),var(--green));background-color:var(--green-dark);color:#fff;padding:3rem 1rem 3.5rem}
.wrap{max-width:1120px;margin:0 auto;padding:0 1rem}
.hero h1{margin:.25rem 0 .75rem;font-size:clamp(1.7rem,4vw,2.5rem);line-height:1.3}
.hero p{margin:.25rem 0;max-width:46rem}
.eyebrow{display:inline-block;background:rgba(255,255,255,.18);border:1px solid rgba(255,255,255,.4);padding:.15rem .8rem;border-radius:99px;font-size:.9rem}
.meta{display:flex;flex-wrap:wrap;gap:.5rem 1.5rem;margin-top:1.2rem;font-size:.95rem}
nav.toc{background:#fff;border-bottom:1px solid var(--line);position:sticky;top:0;z-index:5}
nav.toc ul{list-style:none;padding:.55rem 1rem;display:flex;flex-wrap:wrap;gap:.3rem 1.2rem;max-width:1120px;margin:0 auto}
nav.toc a{font-size:.95rem;padding:.2rem .1rem;display:inline-block}
main{padding:2rem 0 4rem}
section{margin:0 0 3rem}
h2{font-size:1.55rem;margin:0 0 .4rem;padding-left:.7rem;border-left:6px solid var(--green)}
h3{font-size:1.15rem;margin:1.6rem 0 .4rem}
.lead{color:var(--muted);margin:.2rem 0 1.2rem}
.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:1rem;margin:0;padding:0;list-style:none}
.card{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:1.1rem 1.2rem}
.card .num{display:block;font-size:2.3rem;font-weight:700;color:var(--green);line-height:1.1}
.card .lab{display:block;font-weight:600;margin-top:.2rem}
.tw{overflow-x:auto;background:var(--card);border:1px solid var(--line);border-radius:14px}
table{border-collapse:collapse;width:100%;min-width:760px}
caption{text-align:left;padding:.9rem 1rem .4rem;font-weight:700;color:var(--ink)}
th,td{padding:.7rem .9rem;border-top:1px solid var(--line);vertical-align:top;text-align:left}
thead th{background:var(--soft);border-top:0;font-size:.95rem}
tbody th{font-weight:600;background:#fafcfb;width:18%}
tbody th small{font-weight:400;color:var(--muted)}
td.r{white-space:nowrap}
code{font-family:Consolas,"Courier New",monospace;font-size:.85rem;background:#f1f4f2;padding:.05rem .35rem;border-radius:4px}
${TAG_CSS}
.tag{font-size:.8rem;padding:.05rem .55rem}
.sw{display:flex;align-items:center;gap:.6rem}
.chip{display:inline-block;width:1.6rem;height:1.6rem;border-radius:6px;border:1px solid rgba(0,0,0,.25);flex:none}
.sample{display:block;border-radius:6px;border:1px solid rgba(0,0,0,.08);margin-top:.3rem}
.pair{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:1rem 1.2rem;margin:1rem 0}
.pair h3{margin:.1rem 0}
.pair .lead{margin:.1rem 0 .7rem}
.pg{display:grid;grid-template-columns:1fr 1fr;gap:1rem}
.pg figure{margin:0}
.pg .tag{margin-bottom:.35rem}
.cut,.fullimg{display:block;max-width:100%;height:auto;border:1px solid var(--line);border-radius:10px;background:#fff}
.missing{display:flex;align-items:center;justify-content:center;min-height:6rem;border:1px dashed #c9a227;border-radius:10px;background:var(--warn-soft);color:var(--warn);font-weight:700;padding:1rem;text-align:center}
figcaption{font-size:.85rem;color:var(--muted);margin-top:.3rem}
dl.facts{display:grid;grid-template-columns:max-content 1fr;gap:.2rem 1rem;margin:.8rem 0 0;font-size:.92rem}
dl.facts dt{font-weight:700}
dl.facts dd{margin:0}
details{margin:.6rem 0 0}
summary{cursor:pointer;font-weight:600;color:var(--green)}
.pg.full{margin-top:.6rem}
.note{background:var(--warn-soft);border:1px solid #f0d58e;border-radius:12px;padding:.9rem 1.1rem;color:#4d3300}
footer{border-top:1px solid var(--line);padding:1.5rem 0 3rem;color:var(--muted);font-size:.9rem}
@media (max-width:760px){.pg{grid-template-columns:1fr}dl.facts{grid-template-columns:1fr}}
@media print{nav.toc,.skip{display:none}body{background:#fff}header.hero{background:#fff;color:#000;padding:1rem 0}.card,.tw,.pair{break-inside:avoid}details{display:block}}`;

  const facts = (p) => {
    const rows = [];
    if (p.checkCode || p.wcag) rows.push(["檢測碼｜WCAG", `${p.checkCode ? `<code>${e(p.checkCode)}</code>` : "—"}｜${p.wcag ? `WCAG ${e(p.wcag)}` : "—"}`]);
    rows.push(["截圖狀態", e(STATE_LABEL[p.state] || p.state)]);
    if (p.selector) rows.push(["範圍", `<code>${e(p.selector)}</code>${p.url ? `（${e(p.url)}）` : ""}`]);
    if (p.files.length) rows.push(["檔案", p.files.map((f) => `<code>${e(f)}</code>`).join("、")]);
    if (p.ax) rows.push(["無障礙樹", `修改前 <code>${e(p.ax.before ?? "—")}</code> → 修改後 <code>${e(p.ax.after ?? "—")}</code>`]);
    return `<dl class="facts">${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join("")}</dl>`;
  };

  const pairs = view.pairs
    .map(
      (p) => `    <article class="pair" aria-labelledby="v-${e(p.anchor)}">
      <h3 id="v-${e(p.anchor)}">${e(p.title)}${resultTag(p)}</h3>
      ${p.note ? `<p class="lead">${e(p.note)}</p>` : ""}
      <div class="pg">
        ${shotFigure(p, "before", { caption: `修改前（${view.env.before?.label || "修改前"}）` })}
        ${shotFigure(p, "after", { caption: `修改後（${view.env.after?.label || "修改後"}）` })}
      </div>
      ${facts(p)}
      ${
        p.beforeFull || p.afterFull
          ? `<details><summary>查看完整畫面</summary>
        <div class="pg full">
          ${p.beforeFull ? `<figure><img class="fullimg" src="${p.beforeFull}"${fullDims(p)} alt="${e(`修改前完整畫面：${p.title}`)}"><figcaption>修改前完整畫面</figcaption></figure>` : `<figure><div class="missing">無修改前完整畫面</div></figure>`}
          ${p.afterFull ? `<figure><img class="fullimg" src="${p.afterFull}"${fullDims(p)} alt="${e(`修改後完整畫面：${p.title}`)}"><figcaption>修改後完整畫面</figcaption></figure>` : `<figure><div class="missing">無修改後完整畫面</div></figure>`}
        </div>
      </details>`
          : ""
      }
    </article>`,
    )
    .join("\n\n");

  const axTable = view.axRows.length
    ? `<h3>看不見的修改：無障礙樹前後</h3>
  <p class="lead">以下為瀏覽器無障礙樹的角色與名稱（Playwright aria snapshot），實際朗讀用語依 NVDA、VoiceOver 等螢幕閱讀器而略有差異。</p>
  <div class="tw"><table>
    <caption>無障礙樹角色與名稱：修改前、修改後</caption>
    <thead><tr><th scope="col">項目</th><th scope="col">修改前</th><th scope="col">修改後</th></tr></thead>
    <tbody>
${view.axRows.map((r) => `      <tr><th scope="row">${e(r.title)}</th><td><code>${e(r.before ?? "—")}</code></td><td><code>${e(r.after ?? "—")}</code></td></tr>`).join("\n")}
    </tbody>
  </table></div>`
    : "";

  const structure = view.structureRows.length
    ? `<div class="tw"><table>
    <caption>結構與語意修正：修改前、修改後與範圍</caption>
    <thead><tr><th scope="col">項目</th><th scope="col">修改前</th><th scope="col">修改後</th><th scope="col">範圍</th><th scope="col">檢測碼｜WCAG</th></tr></thead>
    <tbody>
${view.structureRows
  .map((r) => `      <tr><th scope="row">${e(r.group)}</th>${structureCells(r)}<td>${r.codes.map((c) => e(c)).join("<br>") || "—"}</td></tr>`)
  .join("\n")}
    </tbody>
  </table></div>`
    : `<p class="lead">本次沒有結構與語意修正項目。</p>`;

  const envRow = (label, env) =>
    `<tr><th scope="row">${label}</th><td>${e(env?.label || "未擷取")}</td><td>${env?.baseUrl ? `<code>${e(env.baseUrl)}</code>` : "—"}</td><td>${env?.commit ? `<code>${e(env.commit)}</code>` : "—"}</td></tr>`;

  const unknown = view.unknown.length
    ? `<div class="note" role="note"><strong>無法判定：</strong>${view.unknown.map((u) => `${e(u.id)} ${e(u.title)}`).join("、")}（缺修改後截圖，未計入通過）。</div>`
    : "";

  return `${head(`${view.title}（完整版）`, css)}
<body>
<a class="skip" href="#main">跳到主要內容</a>

<header class="hero">
  <div class="wrap">
    <span class="eyebrow">無障礙改善成果報告</span>
    <h1>${e(view.heading)}</h1>
    <div class="meta">
      <span>檢測日期：${e(view.dateText)}</span>
      <span>檢測範圍：${e(view.scopeText)}</span>
      <span>參考標準：${e(view.standardText)}</span>
    </div>
  </div>
</header>

<nav class="toc" aria-label="本頁章節">
  <ul>
    <li><a href="#summary">成果摘要</a></li>
    <li><a href="#visual">畫面對照</a></li>
    <li><a href="#structure">結構與語意修正</a></li>
    <li><a href="#contrast">色彩對比對照</a></li>
    <li><a href="#verify">檢測方式</a></li>
  </ul>
</nav>

<main id="main">
<div class="wrap">

<section id="summary" aria-labelledby="h-summary">
  <h2 id="h-summary">成果摘要</h2>
  <ul class="cards">
    ${view.kpi.map((k) => `<li class="card"><span class="num">${e(k.value)}</span><span class="lab">${e(k.label)}</span></li>`).join("\n    ")}
  </ul>
  ${kpiNote(view, "lead")}
  ${unknown}
</section>

<section id="visual" aria-labelledby="h-visual">
  <h2 id="h-visual">畫面對照（真實截圖）</h2>
  <p class="lead">${sourceNote(view)}</p>
${pairs || `  <p class="lead">本次沒有需要截圖的項目。</p>`}
  ${axTable}
</section>

<section id="structure" aria-labelledby="h-structure">
  <h2 id="h-structure">結構與語意修正對照</h2>
  <p class="lead">這些修改不改變畫面外觀，主要讓螢幕閱讀器與鍵盤使用者能正確理解與操作。</p>
  ${structure}
</section>

<section id="contrast" aria-labelledby="h-contrast">
  <h2 id="h-contrast">色彩對比對照</h2>
  <p class="lead">一般文字需達 <strong>4.5 : 1</strong>（大字與非文字元件 3 : 1）。每一列都以實際背景色計算。</p>
  ${colorTable(view.colorRows, "文字色彩對比：修改前、修改後", { block: true })}
</section>

<section id="verify" aria-labelledby="h-verify">
  <h2 id="h-verify">檢測方式</h2>
  <div class="tw"><table>
    <caption>截圖環境</caption>
    <thead><tr><th scope="col">版本</th><th scope="col">環境</th><th scope="col">網址</th><th scope="col">commit</th></tr></thead>
    <tbody>
      ${envRow("修改前", view.env.before)}
      ${envRow("修改後", view.env.after)}
    </tbody>
  </table></div>
  <div class="note" style="margin-top:1rem"><strong>備註：</strong>色彩對比依 WCAG 相對亮度公式、以實際背景色計算，四捨五入到小數 2 位；「大字」指 24px 以上，或 18.66px 以上且粗體。截圖固定 viewport ${view.viewport.width}×${view.viewport.height}、關閉動畫與 transition、等待字型載入，依受影響元素範圍外加 ${e(view.padding)}px 裁切。</div>
</section>

</div>
</main>

<footer>
  <div class="wrap">${e(view.footer)}</div>
</footer>
</body>
</html>
`;
}

