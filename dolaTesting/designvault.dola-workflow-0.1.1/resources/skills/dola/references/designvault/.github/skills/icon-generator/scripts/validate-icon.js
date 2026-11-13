#!/usr/bin/env node
/**
 * validate-icon.js
 *
 * 檢查 SVG 是否符合 Lucide 可機器驗證的規則（root 屬性、元素白名單、
 * 子元素禁用屬性、1px 安全區、數值精度、圓角與密度）。
 * 視覺重量、2px 間距與光學置中無法可靠自動判斷，交給 build-preview.js 的人工對照。
 *
 * Usage:
 *   node validate-icon.js <file.svg|dir> [...more]  → JSON 報告，有 error 時 exit 1
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT_ATTRS = {
  xmlns: 'http://www.w3.org/2000/svg',
  width: '24',
  height: '24',
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  'stroke-width': '2',
  'stroke-linecap': 'round',
  'stroke-linejoin': 'round',
};
export const ALLOWED_TAGS = new Set(['path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon']);
export const FORBIDDEN_CHILD_ATTRS = new Set([
  'fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin',
  'transform', 'style', 'class', 'opacity', 'id',
]);
export const SAFE_MIN = 2;
export const SAFE_MAX = 22;
const EPS = 0.15;
export const MAX_ELEMENTS = 12;
// 依 lucide-static 1.57.0 全庫 2154 個 icon 實測：p95 筆畫總長約 109；超過即提示密度偏高
export const MAX_STROKE_LENGTH = 110;

function parseAttrs(src) {
  const attrs = {};
  for (const m of src.matchAll(/([\w:-]+)\s*=\s*"([^"]*)"/g)) attrs[m[1]] = m[2];
  return attrs;
}

export function parseSvg(text) {
  const clean = text.replace(/<!--[\s\S]*?-->/g, '').replace(/<\?xml[\s\S]*?\?>/g, '');
  const root = clean.match(/<svg\b([^>]*)>/);
  if (!root) return null;
  const body = clean.slice(clean.indexOf(root[0]) + root[0].length, clean.lastIndexOf('</svg>'));
  const children = [];
  for (const m of body.matchAll(/<([a-zA-Z][\w:-]*)\b([^>]*?)\/?>/g)) {
    children.push({ tag: m[1], attrs: parseAttrs(m[2]) });
  }
  return { rootAttrs: parseAttrs(root[1]), children };
}

// ── path 解析：轉成取樣點，用於 bbox 與筆畫長度 ──────────────

function tokenizePath(d) {
  const out = [];
  let i = 0;
  let cmd = null;
  let argIndex = 0;
  const num = () => {
    const m = /^[\s,]*([-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?)/.exec(d.slice(i));
    if (!m) throw new Error(`path 數值解析失敗於位置 ${i}: "${d.slice(i, i + 12)}"`);
    i += m[0].length;
    return parseFloat(m[1]);
  };
  const flag = () => {
    const m = /^[\s,]*([01])/.exec(d.slice(i));
    if (!m) throw new Error(`arc flag 解析失敗於位置 ${i}`);
    i += m[0].length;
    return Number(m[1]);
  };
  const arity = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0 };
  while (i < d.length) {
    const ws = /^[\s,]*/.exec(d.slice(i))[0].length;
    i += ws;
    if (i >= d.length) break;
    const ch = d[i];
    if (/[MmLlHhVvCcSsQqTtAaZz]/.test(ch)) {
      cmd = ch;
      i += 1;
      argIndex = 0;
      if (cmd === 'Z' || cmd === 'z') out.push({ cmd, args: [] });
      continue;
    }
    if (!cmd || /[Zz]/.test(cmd)) throw new Error(`path 缺少指令於位置 ${i}`);
    const up = cmd.toUpperCase();
    const args = [];
    for (let k = 0; k < arity[up]; k += 1) args.push(up === 'A' && (k === 3 || k === 4) ? flag() : num());
    // M 之後的隱式座標視為 L
    const effective = argIndex > 0 && up === 'M' ? (cmd === 'M' ? 'L' : 'l') : cmd;
    out.push({ cmd: effective, args });
    argIndex += 1;
  }
  return out;
}

function arcPoints(x1, y1, rx, ry, phiDeg, fa, fs, x2, y2, steps) {
  if (rx === 0 || ry === 0) return [[x2, y2]];
  const phi = (phiDeg * Math.PI) / 180;
  const cos = Math.cos(phi);
  const sin = Math.sin(phi);
  const dx = (x1 - x2) / 2;
  const dy = (y1 - y2) / 2;
  const x1p = cos * dx + sin * dy;
  const y1p = -sin * dx + cos * dy;
  rx = Math.abs(rx);
  ry = Math.abs(ry);
  const lambda = (x1p * x1p) / (rx * rx) + (y1p * y1p) / (ry * ry);
  if (lambda > 1) {
    rx *= Math.sqrt(lambda);
    ry *= Math.sqrt(lambda);
  }
  const num = rx * rx * ry * ry - rx * rx * y1p * y1p - ry * ry * x1p * x1p;
  const den = rx * rx * y1p * y1p + ry * ry * x1p * x1p;
  let coef = Math.sqrt(Math.max(0, num / den));
  if (fa === fs) coef = -coef;
  const cxp = (coef * rx * y1p) / ry;
  const cyp = (-coef * ry * x1p) / rx;
  const cx = cos * cxp - sin * cyp + (x1 + x2) / 2;
  const cy = sin * cxp + cos * cyp + (y1 + y2) / 2;
  const ang = (ux, uy, vx, vy) => {
    const a = Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy);
    return a;
  };
  const t1 = ang(1, 0, (x1p - cxp) / rx, (y1p - cyp) / ry);
  let dt = ang((x1p - cxp) / rx, (y1p - cyp) / ry, (-x1p - cxp) / rx, (-y1p - cyp) / ry);
  if (!fs && dt > 0) dt -= 2 * Math.PI;
  if (fs && dt < 0) dt += 2 * Math.PI;
  const pts = [];
  for (let s = 1; s <= steps; s += 1) {
    const t = t1 + (dt * s) / steps;
    pts.push([cos * rx * Math.cos(t) - sin * ry * Math.sin(t) + cx, sin * rx * Math.cos(t) + cos * ry * Math.sin(t) + cy]);
  }
  return pts;
}

/** 回傳 subpaths（每個是點陣列），曲線以固定步數取樣 */
export function samplePath(d, steps = 24) {
  const subpaths = [];
  let pts = null;
  let x = 0;
  let y = 0;
  let sx = 0;
  let sy = 0;
  let lastCtrl = null;
  let lastCmd = '';
  const bez = (p0, p1, p2, p3) => {
    for (let s = 1; s <= steps; s += 1) {
      const t = s / steps;
      const u = 1 - t;
      pts.push([
        u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
        u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
      ]);
    }
  };
  for (const { cmd, args } of tokenizePath(d)) {
    const rel = cmd === cmd.toLowerCase();
    const up = cmd.toUpperCase();
    const ox = rel ? x : 0;
    const oy = rel ? y : 0;
    if (up === 'M') {
      x = ox + args[0];
      y = oy + args[1];
      sx = x;
      sy = y;
      pts = [[x, y]];
      subpaths.push(pts);
    } else if (up === 'L' || up === 'T') {
      x = ox + args[0];
      y = oy + args[1];
      pts.push([x, y]);
    } else if (up === 'H') {
      x = ox + args[0];
      pts.push([x, y]);
    } else if (up === 'V') {
      y = oy + args[0];
      pts.push([x, y]);
    } else if (up === 'C') {
      const c1 = [ox + args[0], oy + args[1]];
      const c2 = [ox + args[2], oy + args[3]];
      const e = [ox + args[4], oy + args[5]];
      bez([x, y], c1, c2, e);
      lastCtrl = c2;
      [x, y] = e;
    } else if (up === 'S') {
      const c1 = /[CS]/.test(lastCmd) && lastCtrl ? [2 * x - lastCtrl[0], 2 * y - lastCtrl[1]] : [x, y];
      const c2 = [ox + args[0], oy + args[1]];
      const e = [ox + args[2], oy + args[3]];
      bez([x, y], c1, c2, e);
      lastCtrl = c2;
      [x, y] = e;
    } else if (up === 'Q') {
      const q = [ox + args[0], oy + args[1]];
      const e = [ox + args[2], oy + args[3]];
      bez([x, y], [x + (2 / 3) * (q[0] - x), y + (2 / 3) * (q[1] - y)], [e[0] + (2 / 3) * (q[0] - e[0]), e[1] + (2 / 3) * (q[1] - e[1])], e);
      [x, y] = e;
    } else if (up === 'A') {
      const e = [ox + args[5], oy + args[6]];
      pts.push(...arcPoints(x, y, args[0], args[1], args[2], args[3], args[4], e[0], e[1], steps));
      [x, y] = e;
    } else if (up === 'Z') {
      pts.push([sx, sy]);
      x = sx;
      y = sy;
    }
    lastCmd = up;
  }
  return subpaths;
}

const nums = (s) => (s || '').trim().split(/[\s,]+/).filter(Boolean).map(Number);

/** 把任一元素轉成取樣點的 subpaths */
export function elementToSubpaths({ tag, attrs }) {
  const n = (k, def = 0) => (attrs[k] === undefined ? def : Number(attrs[k]));
  const ellipse = (cx, cy, rx, ry) => {
    const pts = [];
    for (let s = 0; s <= 48; s += 1) {
      const t = (2 * Math.PI * s) / 48;
      pts.push([cx + rx * Math.cos(t), cy + ry * Math.sin(t)]);
    }
    return [pts];
  };
  if (tag === 'path') return samplePath(attrs.d || '');
  if (tag === 'circle') return ellipse(n('cx'), n('cy'), n('r'), n('r'));
  if (tag === 'ellipse') return ellipse(n('cx'), n('cy'), n('rx'), n('ry'));
  if (tag === 'line') return [[[n('x1'), n('y1')], [n('x2'), n('y2')]]];
  if (tag === 'polyline' || tag === 'polygon') {
    const v = nums(attrs.points);
    const pts = [];
    for (let k = 0; k + 1 < v.length; k += 2) pts.push([v[k], v[k + 1]]);
    if (tag === 'polygon' && pts.length) pts.push(pts[0]);
    return [pts];
  }
  if (tag === 'rect') {
    const x = n('x');
    const y = n('y');
    const w = n('width');
    const h = n('height');
    const r = Math.min(n('rx', n('ry')), w / 2, h / 2);
    if (!r) return [[[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]]];
    const d = `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`;
    return samplePath(d);
  }
  return [];
}

export function measure(children) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let length = 0;
  for (const el of children) {
    for (const sp of elementToSubpaths(el)) {
      for (let k = 0; k < sp.length; k += 1) {
        const [px, py] = sp[k];
        minX = Math.min(minX, px);
        minY = Math.min(minY, py);
        maxX = Math.max(maxX, px);
        maxY = Math.max(maxY, py);
        if (k > 0) length += Math.hypot(px - sp[k - 1][0], py - sp[k - 1][1]);
      }
    }
  }
  const r = (v) => Math.round(v * 100) / 100;
  return { bbox: { minX: r(minX), minY: r(minY), maxX: r(maxX), maxY: r(maxY) }, strokeLength: r(length) };
}

const decimals = (s) => {
  const out = [];
  for (const m of String(s).matchAll(/\.(\d+)/g)) out.push(m[1].length);
  return out.length ? Math.max(...out) : 0;
};

export function validateSvgText(text, name = '') {
  const errors = [];
  const warnings = [];
  const svg = parseSvg(text);
  if (!svg) {
    return { name, pass: false, errors: ['找不到 <svg> 根元素：檔案可能不是 SVG 或已損毀；請確認檔案內容以 <svg 開頭'], warnings, metrics: null };
  }
  for (const [k, v] of Object.entries(ROOT_ATTRS)) {
    if (svg.rootAttrs[k] !== v) {
      errors.push(`root ${k}="${svg.rootAttrs[k] ?? '(缺)'}"，應為 "${v}"：可能從設計工具匯出時被改寫；請改回 Lucide 模板屬性`);
    }
  }
  if (name && svg.rootAttrs.class && svg.rootAttrs.class !== `lucide lucide-${name}`) {
    warnings.push(`root class 應為 "lucide lucide-${name}"`);
  }
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name)) {
    warnings.push(`檔名 "${name}" 不是 kebab-case：請改成 Lucide 命名格式，例如 watering-can`);
  }
  if (svg.children.length === 0) errors.push('沒有任何圖形元素：SVG 內容為空；請加入 path/rect/circle 等元素');
  for (const el of svg.children) {
    if (!ALLOWED_TAGS.has(el.tag)) {
      errors.push(`不允許的元素 <${el.tag}>：Lucide 只用 ${[...ALLOWED_TAGS].join('/')}；請把 g/text/defs 等展開或移除`);
      continue;
    }
    for (const a of Object.keys(el.attrs)) {
      if (a === 'fill' && el.tag === 'circle' && el.attrs[a] === 'currentColor') {
        warnings.push('<circle fill="currentColor">：實心點只在資料點類 icon 使用；一般情況請改用 h.01 圓點寫法');
      } else if (FORBIDDEN_CHILD_ATTRS.has(a)) {
        errors.push(`<${el.tag}> 帶有 ${a}="${el.attrs[a]}"：子元素不得覆寫樣式或變形；請移除，樣式只由 root 決定`);
      }
    }
    for (const v of Object.values(el.attrs)) {
      if (decimals(v) > 3) {
        warnings.push(`<${el.tag}> 有超過 3 位小數的數值：Lucide 座標最多 3 位小數；請四捨五入`);
        break;
      }
    }
    if (el.tag === 'rect') {
      const w = Number(el.attrs.width);
      const h = Number(el.attrs.height);
      const rx = Number(el.attrs.rx ?? el.attrs.ry ?? 0);
      const expected = Math.max(w, h) >= 8 ? 2 : 1;
      if (rx < Math.min(w, h) / 2 && rx !== expected) {
        warnings.push(`<rect ${w}×${h}> rx=${rx}：寬或高達 8px 的形狀應 rx=2、更小的應 rx=1（膠囊形 rx=短邊一半除外）`);
      }
    }
    if (el.tag === 'circle' || el.tag === 'rect' || el.tag === 'line') {
      const keys = el.tag === 'circle' ? ['cx', 'cy', 'r'] : el.tag === 'rect' ? ['x', 'y', 'width', 'height'] : ['x1', 'y1', 'x2', 'y2'];
      const off = keys.filter((k) => el.attrs[k] !== undefined && (Number(el.attrs[k]) * 2) % 1 !== 0);
      if (off.length) warnings.push(`<${el.tag}> 的 ${off.join('/')} 不在 0.5 像素格上：低解析度螢幕可能糊掉`);
    }
  }
  let metrics = null;
  try {
    metrics = measure(svg.children.filter((el) => ALLOWED_TAGS.has(el.tag)));
    const { bbox } = metrics;
    if (bbox.minX < SAFE_MIN - EPS || bbox.minY < SAFE_MIN - EPS || bbox.maxX > SAFE_MAX + EPS || bbox.maxY > SAFE_MAX + EPS) {
      errors.push(`幾何超出安全區：bbox=(${bbox.minX},${bbox.minY})–(${bbox.maxX},${bbox.maxY})，路徑須落在 ${SAFE_MIN}–${SAFE_MAX}（2px 線寬 + 1px 留白）；請縮小或內移`);
    }
    const cx = (bbox.minX + bbox.maxX) / 2;
    const cy = (bbox.minY + bbox.maxY) / 2;
    if (Math.abs(cx - 12) > 1.5 || Math.abs(cy - 12) > 1.5) {
      warnings.push(`幾何中心 (${cx.toFixed(1)}, ${cy.toFixed(1)}) 偏離 (12, 12) 超過 1.5px：除非是刻意的光學修正，請重新置中`);
    }
    if (metrics.strokeLength > MAX_STROKE_LENGTH) {
      warnings.push(`筆畫總長 ${metrics.strokeLength} 超過 ${MAX_STROKE_LENGTH}（Lucide p95）：密度偏高，請簡化細節`);
    }
  } catch (err) {
    errors.push(`幾何解析失敗：${err.message}；請確認 path d 語法正確`);
  }
  if (svg.children.length > MAX_ELEMENTS) {
    warnings.push(`元素數 ${svg.children.length} 超過 ${MAX_ELEMENTS}：密度偏高，請合併或刪減細節`);
  }
  return { name, pass: errors.length === 0, errors, warnings, metrics: metrics && { ...metrics, elements: svg.children.length } };
}

export function collectSvgFiles(inputs) {
  const files = [];
  for (const p of inputs) {
    const stat = fs.statSync(p);
    if (stat.isDirectory()) {
      for (const f of fs.readdirSync(p).sort()) if (f.endsWith('.svg')) files.push(path.join(p, f));
    } else files.push(p);
  }
  return files;
}

export function validateFile(file) {
  return validateSvgText(fs.readFileSync(file, 'utf8'), path.basename(file, '.svg'));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const inputs = process.argv.slice(2);
  if (!inputs.length) {
    console.error('用法：node validate-icon.js <file.svg|dir> [...]');
    process.exit(2);
  }
  const report = collectSvgFiles(inputs).map(validateFile);
  console.log(JSON.stringify(report, null, 2));
  process.exit(report.every((r) => r.pass) ? 0 : 1);
}
