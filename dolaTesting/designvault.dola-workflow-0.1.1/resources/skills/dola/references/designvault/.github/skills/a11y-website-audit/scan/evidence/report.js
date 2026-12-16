/* 由 evidence.json 產生修復對照報告 */

import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { mergeColorRows, meetsContrast } from "./contrast.js";
import { imageDataUri, isSupportedImage, pngSize } from "./html.js";
import { assertValid, effectiveResult, inferState, isVisual, kindsOf, loadManifest, saveManifest } from "./manifest.js";
import { renderA4, renderFull, renderWeb } from "./templates/improvement.js";
import { renderReply } from "./templates/reply.js";

export const VARIANTS = ["web", "a4", "full"];
export const OUTPUT_FILES = { web: "index.html", a4: "index_A4.html", full: "index_完整版.html" };

const SCOPE_LABEL = { front: "前台", all: "全站" };

function dateText(date) {
  return String(date || "").replace(/-/g, "/");
}

function standardText(project) {
  const level = project.level || "AA";
  return project.standard === "wcag" ? `WCAG 2.2 ${level}` : `網站無障礙規範 115.05 ${level}／WCAG 2.2`;
}

function countText(count) {
  if (count === undefined || count === null || count === "") return "—";
  return typeof count === "number" ? `${count} 處` : String(count);
}

/* 以 git diff --name-only 計算修改檔案數 */
export function filesChangedFromGit(repo, range) {
  const r = spawnSync("git", ["-C", repo, "diff", "--name-only", range], { encoding: "utf-8" });
  if (r.status !== 0) throw new Error(`git diff 失敗：${(r.stderr || "").trim()}`);
  return r.stdout.split(/\r?\n/).filter(Boolean).length;
}

function groupStructure(items) {
  const groups = new Map();
  for (const item of items) {
    if (!kindsOf(item).includes("structure") || !item.structure) continue;
    const s = item.structure;
    const key = s.group || item.title;
    const code = [item.checkCode, item.wcag ? `WCAG ${item.wcag}` : ""].filter(Boolean).join("｜");
    const g = groups.get(key);
    if (!g) {
      groups.set(key, { group: key, befores: [s.before], afters: [s.after], counts: [s.count], codes: code ? [code] : [] });
      continue;
    }
    if (!g.befores.includes(s.before)) g.befores.push(s.before);
    if (!g.afters.includes(s.after)) g.afters.push(s.after);
    g.counts.push(s.count);
    if (code && !g.codes.includes(code)) g.codes.push(code);
  }
  return [...groups.values()].map((g) => {
    const counts = g.counts.filter((c) => c !== undefined && c !== null && c !== "");
    const count = counts.length && counts.every((c) => typeof c === "number") ? counts.reduce((a, b) => a + b, 0) : counts.map(countText).join("、");
    return {
      group: g.group,
      before: g.befores.filter(Boolean).join("；") || "—",
      after: g.afters.filter(Boolean).join("；") || "—",
      count: countText(count),
      codes: g.codes,
    };
  });
}

/* PNG 實際像素換算成 CSS 顯示尺寸，報告不放大超過原尺寸 */
function cssSize(file, scale) {
  const s = pngSize(fs.readFileSync(file));
  return s ? { width: Math.round(s.width / scale), height: Math.round(s.height / scale) } : null;
}

/* 局部裁切圖以 PNG 實際像素寬顯示（高解析擷取放大後仍清晰），整頁圖維持 CSS 尺寸 */
function cropSize(file) {
  return cssSize(file, 1);
}

function anchorOf(id) {
  return String(id).replace(/[^A-Za-z0-9_-]/g, "_");
}

/* 改善對照的資料模型 */
export function buildImprovementView(manifest, dir) {
  const project = manifest.project || {};
  const scopeLabel = SCOPE_LABEL[project.scope] || project.scope || "";
  const items = (manifest.items || []).map((item) => ({ ...item, result: effectiveResult(item, dir) }));
  const colorRows = mergeColorRows(items).map((r) => ({
    ...r,
    beforeOk: meetsContrast(r.before, r),
    afterOk: meetsContrast(r.after, r),
  }));
  const unknown = items.filter((i) => i.result === "unknown");
  const scale = manifest.deviceScaleFactor ?? 1;
  const pairs = items.filter(isVisual).map((item) => {
    const shots = item.screenshots || {};
    const before = imageDataUri(shots.before, dir);
    const after = item.result === "unknown" ? null : imageDataUri(shots.after, dir);
    const sizeFile = [shots.before, shots.after].find((f) => f && f.toLowerCase().endsWith(".png") && fs.existsSync(path.resolve(dir, f)));
    const size = sizeFile ? cropSize(path.resolve(dir, sizeFile)) : null;
    const fullFile = [shots.beforeFull, shots.afterFull].find((f) => f && f.toLowerCase().endsWith(".png") && fs.existsSync(path.resolve(dir, f)));
    const fullSize = fullFile ? cssSize(path.resolve(dir, fullFile), scale) : null;
    return {
      id: item.id,
      anchor: anchorOf(item.id),
      title: item.title,
      note: item.note,
      before,
      after,
      beforeFull: imageDataUri(shots.beforeFull, dir),
      afterFull: item.result === "unknown" ? null : imageDataUri(shots.afterFull, dir),
      width: size?.width,
      height: size?.height,
      fullWidth: fullSize?.width,
      fullHeight: fullSize?.height,
      result: item.result,
      checkCode: item.checkCode,
      wcag: item.wcag,
      files: item.files || [],
      ax: item.ax,
      state: inferState(item),
      selector: item.selector,
      url: item.url,
    };
  });
  const axRows = items.filter((i) => i.ax && (i.ax.before || i.ax.after)).map((i) => ({ title: i.title, before: i.ax.before, after: i.ax.after }));
  const kpi = manifest.kpi || {};
  const pages = new Set(items.map((i) => i.url).filter((u) => u !== undefined && u !== null));
  const colorsAA = colorRows.filter((r) => r.afterOk && !r.unknown).length;
  const show = (v) => (v === undefined || v === null || v === "" ? "—" : String(v));
  const kpiList = [
    { value: kpi.filesChanged === undefined || kpi.filesChanged === null ? "未統計" : String(kpi.filesChanged), label: "個檔案修改", short: "檔案修改" },
    { value: show(kpi.pagesChecked ?? (pages.size || null)), label: "頁完成檢測", short: "頁檢測" },
    { value: String(colorsAA), label: "組色彩達 AA", short: "組色彩達 AA" },
    { value: show(kpi.newIssues), label: "項新增問題", short: "新增問題" },
  ];
  if (unknown.length) kpiList.push({ value: String(unknown.length), label: "項無法判定", short: "無法判定" });
  const site = project.site || project.name;
  const heading = `${scopeLabel}無障礙改善\u3000修改前後對照`;
  const scopeText = project.scopeBasis ? `${scopeLabel}（${project.scopeBasis}）` : scopeLabel || "—";
  return {
    title: `${site} ${scopeLabel}無障礙改善對照`,
    heading,
    site,
    dateText: dateText(manifest.date),
    scopeText,
    standardText: standardText(project),
    metaLine: `${site}｜${dateText(manifest.date)}｜範圍：${scopeText}｜標準：${standardText(project)}`,
    footer: `${site} ${scopeLabel}無障礙改善對照｜${dateText(manifest.date)}`,
    kpi: kpiList,
    kpiNote: kpi.filesChanged === undefined || kpi.filesChanged === null ? "檔案修改數未統計：未提供 git 範圍（report --repo --range）" : "",
    structureRows: groupStructure(items),
    colorRows,
    pairs,
    axRows,
    unknown,
    env: manifest.environments || {},
    viewport: { width: 1280, height: 800, ...(manifest.viewport || {}) },
    mask: manifest.mask || [],
    padding: manifest.padding ?? 24,
  };
}

/* 提問回覆的資料模型；客戶圖不存在時報錯 */
export function buildReplyView(manifest, dir) {
  const project = manifest.project || {};
  const site = project.site || project.name;
  const replies = manifest.reply || [];
  const questions = new Set(replies.map((r) => r.question).filter(Boolean));
  const shared = questions.size === 1 ? [...questions][0] : null;
  const missing = [];
  const view = replies.map((r) => ({
    id: r.id,
    anchor: anchorOf(r.id),
    title: r.title,
    status: r.status,
    pass: !r.status || r.status === "通過",
    circled: r.circled,
    question: r.question,
    showQuestion: !shared,
    answer: r.answer || "",
    clientImages: (r.clientImages || []).map((img) => {
      if (!isSupportedImage(img.src)) throw new Error(`回覆 ${r.id} 的客戶圖格式不支援：${img.src}`);
      const src = imageDataUri(img.src, dir);
      if (!src) missing.push(`${r.id}：${img.src}`);
      return { caption: img.caption || "客戶截圖", src };
    }),
    current: (r.current || []).map((cur) => {
      const file = cur.screenshot || cur.src;
      const abs = file && path.resolve(dir, file);
      const size = abs && abs.toLowerCase().endsWith(".png") && fs.existsSync(abs) ? cropSize(abs) : null;
      return { caption: cur.caption || "目前", src: imageDataUri(file, dir), width: size?.width, height: size?.height };
    }),
  }));
  if (missing.length) throw new Error(`找不到客戶截圖：\n- ${missing.join("\n- ")}`);
  const date = dateText(manifest.date);
  return {
    title: `${site} 無障礙提問回覆對照`,
    heading: `${site} 無障礙提問回覆對照`,
    sub: `左：客戶截圖\u3000右：目前畫面（${manifest.environments?.after?.label || "修改後版本"}）\u3000${date}${shared ? `\u3000圈選處提問「${shared}」的回覆列於各項標題下` : ""}`,
    footer: `${site} 無障礙提問回覆對照｜${date}`,
    replies: view,
  };
}

async function launchBrowser() {
  try {
    const { chromium } = await import("playwright");
    return await chromium.launch({ headless: true });
  } catch {
    return null;
  }
}

/* A4 版逐步減少畫面對照組數與表格列數，直到單頁放得下 */
export async function fitA4(view, browser) {
  if (!browser) {
    const limits = { pairs: Math.min(view.pairs.length, 6) };
    return { html: renderA4(view, limits), limits, verified: false };
  }
  const page = await browser.newPage({ viewport: { width: 900, height: 1200 } });
  const overflows = async (html) => {
    await page.setContent(html, { waitUntil: "load" });
    return page.evaluate(() => {
      const s = document.querySelector(".sheet");
      return s.scrollHeight > s.clientHeight + 1;
    });
  };
  try {
    const limits = { pairs: view.pairs.length, structRows: view.structureRows.length, colorRows: view.colorRows.length };
    let html = renderA4(view, limits);
    while (await overflows(html)) {
      if (limits.pairs > 0) limits.pairs -= 1;
      else if (limits.structRows === 0 && limits.colorRows === 0) break;
      else if (limits.colorRows >= limits.structRows) limits.colorRows -= 1;
      else limits.structRows -= 1;
      html = renderA4(view, limits);
    }
    return { html, limits, verified: true };
  } finally {
    await page.close();
  }
}

/* report 主流程 */
export async function buildReport({ manifestPath, variants = VARIANTS, repo, range, browser: shared, log = console.log }) {
  const dir = path.dirname(path.resolve(manifestPath));
  const manifest = loadManifest(manifestPath);
  assertValid(manifest).forEach((w) => log(`⚠️  ${w}`));
  const written = [];

  if (repo) {
    const r = range || (manifest.environments?.before?.commit && manifest.environments?.after?.commit
      ? `${manifest.environments.before.commit}..${manifest.environments.after.commit}`
      : null);
    if (!r) throw new Error("--repo 需搭配 --range <before>..<after>，或 environments 兩邊都有 commit");
    manifest.kpi = { ...(manifest.kpi || {}), filesChanged: filesChangedFromGit(repo, r) };
    saveManifest(manifestPath, manifest);
  }

  if (manifest.mode === "reply") {
    const file = path.join(dir, OUTPUT_FILES.web);
    fs.writeFileSync(file, renderReply(buildReplyView(manifest, dir)), "utf-8");
    written.push(file);
    return { files: written };
  }

  const bad = variants.filter((v) => !VARIANTS.includes(v));
  if (bad.length) throw new Error(`--variants 只接受 ${VARIANTS.join(",")}，收到 ${bad.join(",")}`);
  const view = buildImprovementView(manifest, dir);
  if (view.unknown.length) log(`⚠️  ${view.unknown.length} 項無法判定（缺修改後截圖）：${view.unknown.map((u) => u.id).join(", ")}`);
  let a4Info = null;
  for (const v of variants) {
    const file = path.join(dir, OUTPUT_FILES[v]);
    let html;
    if (v === "web") html = renderWeb(view);
    if (v === "full") html = renderFull(view);
    if (v === "a4") {
      const browser = shared || (await launchBrowser());
      try {
        a4Info = await fitA4(view, browser);
      } finally {
        if (browser && !shared) await browser.close();
      }
      html = a4Info.html;
      if (!a4Info.verified) log("⚠️  無法啟動瀏覽器，A4 版未驗證是否溢出單頁");
      else if (a4Info.limits.pairs < view.pairs.length) log(`ℹ️  A4 版放入 ${a4Info.limits.pairs}／${view.pairs.length} 組畫面對照`);
    }
    fs.writeFileSync(file, html, "utf-8");
    written.push(file);
  }
  return { files: written, a4: a4Info?.limits, unknown: view.unknown.map((u) => u.id) };
}
