/* 三種改善對照版型共用的片段 */

import { escapeHtml as e, escapeWithCode } from "../html.js";
import { safeHex } from "../contrast.js";

export const FONT = `"Noto Sans TC","Microsoft JhengHei",system-ui,sans-serif`;

export const STATE_LABEL = {
  default: "一般狀態",
  focus: "鍵盤焦點",
  hover: "滑鼠懸停",
  "target-size": "目標尺寸標示",
  "reflow-320": "寬 320px 重排",
  "text-spacing": "文字間距加大",
  expanded: "展開狀態",
};

export function ratioTag(side, ok, unknown) {
  if (!side || typeof side.ratio !== "number") return `<span class="tag warn">—</span>`;
  const cls = unknown ? "warn" : ok ? "ok" : "bad";
  return `<span class="tag ${cls}">${side.ratio.toFixed(2)}</span>`;
}

/* 色塊：前景有變就顯示前景，否則顯示底色 */
export function colorFocus(row) {
  const fgChanged = (row.before?.fg || "").toUpperCase() !== (row.after?.fg || "").toUpperCase();
  return fgChanged || !row.before?.bg ? "fg" : "bg";
}

export function swatch(side, focus, { withSample = true, sample = "", block = false } = {}) {
  if (!side) return "—";
  const fg = safeHex(side.fg);
  const bg = safeHex(side.bg);
  const shown = focus === "bg" ? bg : fg;
  const label = shown ? `${focus === "bg" ? "底 " : ""}${shown}` : "—";
  const chip = shown ? `<span class="chip" style="background:${shown}" aria-hidden="true"></span>` : "";
  const sampleHtml = withSample && fg && bg ? ` ${sampleImage(sample, fg, bg)}` : "";
  return block ? `<div class="sw">${chip}<code>${label}</code></div>${sampleHtml}` : `${chip}<code>${label}</code>${sampleHtml}`;
}

/* 示範文字以 SVG 圖片呈現，原色重現且附替代文字 */
export function sampleImage(text, fg, bg) {
  const t = String(text || "Aa");
  const width = Math.ceil([...t].reduce((w, ch) => w + (ch.charCodeAt(0) > 0x2e80 ? 15 : 8.5), 0) + 16);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="26"><rect width="100%" height="100%" rx="6" fill="${bg}"/><text x="8" y="18" font-family="Noto Sans TC,Microsoft JhengHei,sans-serif" font-size="14" font-weight="600" fill="${fg}">${e(t)}</text></svg>`;
  return `<img class="sample" src="data:image/svg+xml,${encodeURIComponent(svg)}" width="${width}" height="26" alt="${e(`示範「${t}」：文字 ${fg}、底色 ${bg}`)}">`;
}

export function colorRowTh(row, { short = false } = {}) {
  const notes = [];
  if (row.large) notes.push("大字，需 3");
  else if (row.nonText) notes.push("非文字元件，需 3");
  if (row.bgUncertain) notes.push("背景含圖片，需人工確認");
  if (row.unknown) notes.push("無法判定（缺修改後截圖）");
  const small = notes.length && !short ? `<br><small>${e(notes.join("；"))}</small>` : notes.length ? `<small>（${e(notes.join("；"))}）</small>` : "";
  return `<th scope="row">${e(row.name)}${small}</th>`;
}

export function structureCells(row) {
  return `<td>${escapeWithCode(row.before)}</td><td>${escapeWithCode(row.after)}</td><td class="r">${e(row.count)}</td>`;
}

export function shotFigure(pair, side, { tag = true, caption = "" } = {}) {
  const src = side === "before" ? pair.before : pair.after;
  const label = side === "before" ? "修改前" : "修改後";
  const cls = side === "before" ? "bad" : "ok";
  const tagHtml = tag ? `<span class="tag ${cls}">${label}</span>` : "";
  const cap = caption ? `<figcaption>${e(caption)}</figcaption>` : "";
  if (!src) {
    const msg = side === "after" ? "無法判定（缺修改後截圖）" : "無修改前截圖";
    return `<figure>${tagHtml}<div class="missing">${msg}</div>${cap}</figure>`;
  }
  return `<figure>${tagHtml}<img class="cut" src="${src}" alt="${e(`${label}：${pair.title}`)}"${pair.width ? ` width="${pair.width}" height="${pair.height}"` : ""}>${cap}</figure>`;
}

export function resultTag(pair) {
  if (pair.result === "unknown") return ` <span class="tag warn">無法判定</span>`;
  if (pair.result === "fail") return ` <span class="tag bad">未通過</span>`;
  return "";
}

export function sourceNote(view) {
  const b = view.env.before;
  const a = view.env.after;
  const part = (label, env) =>
    env ? `${label}：${e(env.label)}${env.commit ? `（<code>${e(env.commit)}</code>）` : ""}` : `${label}：未擷取`;
  return `${part("修改前", b)}；${part("修改後", a)}。同頁、同位置裁切（viewport ${view.viewport.width}×${view.viewport.height}，關閉動畫、等待字型載入${view.mask.length ? `，遮罩 ${view.mask.map((m) => `<code>${e(m)}</code>`).join("、")}` : ""}）。`;
}
