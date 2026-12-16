#!/usr/bin/env node
/**
 * render-report.js
 *
 * 把稽核結果 JSON 套進 templates/audit-report.html，產出自包含的單檔 HTML 報告。
 * 代理只需要寫 JSON，不必每次重寫整頁 HTML。
 *
 * Usage:
 *   node render-report.js <audit.json> [--out <path>] [--root <repo root>]
 * 未指定 --out 時寫入 <root>/output/figma-audits/{auditedAt}-{target}.html。
 * 不論是否指定 --out，同名檔已存在時都加 -2、-3，不覆蓋。
 * 輸出：stdout 為實際寫入的路徑。
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const TEMPLATE_PATH = path.join(HERE, '..', 'templates', 'audit-report.html');
export const PLACEHOLDER = '/*__AUDIT_DATA__*/null';
export const SEVERITIES = ['critical', 'high', 'medium', 'low'];
export const PANEL_TYPES = ['bars', 'stack', 'kpis', 'table', 'contrast'];

/** 回傳錯誤訊息陣列；空陣列代表通過。每則訊息含問題與下一步。 */
export function validateReport(data) {
  const errors = [];
  const need = (cond, msg) => { if (!cond) errors.push(msg); };
  if (!data || typeof data !== 'object') return ['稽核資料不是物件：JSON 結構錯誤；請確認檔案內容是一個 {...} 物件'];

  need(data.file && typeof data.file.name === 'string' && data.file.name, '缺少 file.name：沒有檔案名稱；請填入 Figma 檔名');
  need(/^\d{4}-\d{2}-\d{2}$/.test(data.auditedAt || ''), 'auditedAt 不是 YYYY-MM-DD：日期格式錯誤；請改成例如 2026-10-29');
  need(data.scope && typeof data.scope.label === 'string' && data.scope.label, '缺少 scope.label：沒有稽核範圍；請填入頁面、section 或 frame 名稱');
  need(['audit', 'fix'].includes(data.mode ?? 'audit'), 'mode 只能是 audit 或 fix：模式值錯誤；未修改 Figma 時填 audit');

  const dims = Array.isArray(data.dimensions) ? data.dimensions : [];
  need(dims.length > 0, '缺少 dimensions：沒有任何檢查面向；至少要有 { key: "components", label: "元件與命名" }');
  const keys = new Set();
  dims.forEach((d, i) => {
    need(d && d.key && d.label, `dimensions[${i}] 缺少 key 或 label：面向定義不完整；請補上`);
    if (d && d.key) {
      need(!keys.has(d.key), `dimensions 的 key「${d.key}」重複：同一面向定義兩次；請合併`);
      keys.add(d.key);
    }
    if (d && d.score !== undefined) need(typeof d.score === 'number' && d.score >= 0 && d.score <= 100, `dimensions[${i}].score 不在 0–100：分數超出範圍；請修正或移除`);
  });
  if (data.overall !== undefined) need(data.overall && typeof data.overall.score === 'number' && data.overall.score >= 0 && data.overall.score <= 100, 'overall.score 不在 0–100：總分超出範圍；請修正或移除 overall');
  for (const k of ['notApplicable', 'priorities', 'panels', 'strengths', 'limitations']) {
    if (data[k] !== undefined) need(Array.isArray(data[k]), `${k} 不是陣列：格式錯誤；請改成 [...] 或移除該欄位`);
  }
  const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
  if (Array.isArray(data.notApplicable)) need(data.notApplicable.every((n) => isObj(n) && n.target), 'notApplicable 有項目格式錯誤：請改成 [{ target, reason }]');
  if (Array.isArray(data.priorities)) need(data.priorities.every((p) => isObj(p) && p.title), 'priorities 有項目格式錯誤：請改成 [{ title, why, gain }]');

  const findings = Array.isArray(data.findings) ? data.findings : null;
  need(findings, '缺少 findings 陣列：沒有問題清單；沒有問題時請填空陣列 []');
  const ids = new Set();
  (findings || []).forEach((f, i) => {
    const at = `findings[${i}]${f && f.id ? `（${f.id}）` : ''}`;
    need(f && f.id && f.title, `${at} 缺少 id 或 title：問題沒有編號或標題；請補上`);
    if (f && f.id) { need(!ids.has(f.id), `${at} 的 id 重複：兩筆問題同編號；請改成唯一編號`); ids.add(f.id); }
    need(f && keys.has(f.dimension), `${at} 的 dimension「${f && f.dimension}」不在 dimensions 中：面向未定義；請改成已定義的 key 或補上該面向`);
    need(f && SEVERITIES.includes(f.severity), `${at} 的 severity「${f && f.severity}」無效：只能是 ${SEVERITIES.join('／')}`);
    if (f && f.evidence !== undefined) need(Array.isArray(f.evidence) && f.evidence.every(isObj), `${at} 的 evidence 格式錯誤：要是物件陣列；請改成 [{ nodeId, nodeName, frameName, value }]`);
  });

  (Array.isArray(data.panels) ? data.panels : []).forEach((p, i) => {
    need(p && PANEL_TYPES.includes(p.type), `panels[${i}] 的 type「${p && p.type}」無效：只能是 ${PANEL_TYPES.join('／')}`);
    need(p && p.title, `panels[${i}] 缺少 title：面板沒有標題；請補上`);
    if (p && PANEL_TYPES.includes(p.type)) panelErrors(p).forEach((e) => errors.push(`panels[${i}]（${p.type}）${e}`));
  });
  return errors;
}

const isNum = (v) => typeof v === 'number' && Number.isFinite(v);

/** 各面板類型的必要資料；缺了模板渲染會中斷，後面的區塊就不會顯示。 */
function panelErrors(p) {
  const list = (key, ok, shape) => {
    if (!Array.isArray(p[key])) return [`缺少 ${key} 陣列：面板沒有資料；請改成 ${shape}`];
    return p[key].some((r) => !ok(r)) ? [`${key} 有項目格式錯誤：請改成 ${shape}`] : [];
  };
  switch (p.type) {
    case 'bars': return list('rows', (r) => r && isNum(r.value), '[{ label, value: 數字 }]');
    case 'stack': return list('segments', (s) => s && isNum(s.value), '[{ label, value: 數字, tone? }]');
    case 'kpis': return list('items', (k) => k && k.label !== undefined, '[{ label, value }]');
    case 'table': return [...list('columns', (c) => c !== undefined, '[欄名, ...]'), ...list('rows', Array.isArray, '[[儲存格, ...], ...]')];
    case 'contrast': return list('rows', (r) => r && isNum(r.ratio) && isNum(r.required), '[{ fg, bg, ratio: 數字, required: 數字, count? }]');
    default: return [];
  }
}

/** 把資料嵌進模板；跳脫 </ 與 U+2028/2029，避免提前結束 <script>。 */
export function buildHtml(data, template = fs.readFileSync(TEMPLATE_PATH, 'utf8')) {
  if (!template.includes(PLACEHOLDER)) throw new Error(`模板缺少資料佔位符 ${PLACEHOLDER}：模板被改壞；請還原 templates/audit-report.html`);
  const json = JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replaceAll(String.fromCharCode(0x2028), String.raw`\u2028`)
    .replaceAll(String.fromCharCode(0x2029), String.raw`\u2029`);
  return template.replace(PLACEHOLDER, () => json);
}

/** 檔名用的目標名稱：保留中英數，其餘轉成連字號。 */
export function slugify(text) {
  const s = String(text || '').normalize('NFKC').trim().toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '');
  return s.slice(0, 60) || 'figma-audit';
}

/** 同名檔存在時加流水號（-2、-3），不覆蓋既有報告。 */
export function freePath(file, exists = fs.existsSync) {
  const { dir, name, ext } = path.parse(file);
  let candidate = file;
  for (let n = 2; exists(candidate); n++) candidate = path.join(dir, `${name}-${n}${ext}`);
  return candidate;
}

/** 預設輸出路徑：output/figma-audits/{auditedAt}-{target}.html。 */
export function resolveOutputPath(data, root, exists = fs.existsSync) {
  const base = `${data.auditedAt}-${slugify(data.target || data.file.name)}`;
  return freePath(path.join(root, 'output', 'figma-audits', `${base}.html`), exists);
}

export function renderReport(jsonPath, { out, root = process.cwd() } = {}) {
  let data;
  try {
    data = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
  } catch (e) {
    throw new Error(`讀不到稽核資料 ${jsonPath}：${e.message}；請確認路徑與 JSON 格式`);
  }
  const errors = validateReport(data);
  if (errors.length) throw new Error(`稽核資料有 ${errors.length} 個問題：\n- ${errors.join('\n- ')}`);
  const target = out ? freePath(path.resolve(out)) : resolveOutputPath(data, root);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, buildHtml(data), 'utf8');
  return target;
}

function parseArgs(argv) {
  const args = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--out') args.out = argv[++i];
    else if (argv[i] === '--root') args.root = argv[++i];
    else args._.push(argv[i]);
  }
  return args;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = parseArgs(process.argv.slice(2));
  if (!args._[0]) {
    console.error('用法：node render-report.js <audit.json> [--out <path>] [--root <repo root>]');
    process.exit(2);
  }
  try {
    console.log(renderReport(args._[0], { out: args.out, root: args.root }));
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}
