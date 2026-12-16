#!/usr/bin/env node
/**
 * build-figma-code.js
 *
 * 把驗證過的 SVG 轉成一段 Figma Plugin API 程式碼，交給 figma-console 的 figma_execute 執行，
 * 在指定頁面的 Section 內建立 icon component（結構：size×size frame → 單一 Vector、圓頭圓角 stroke、constraints SCALE）。
 *
 * Usage:
 *   node build-figma-code.js <file.svg|dir> [--size 16] [--prefix "icons / generated / "]
 *                            [--section "icon-generator"] [--page "<頁面名稱>"] [--color "#000000"]
 * 輸出：stdout 為可直接貼進 figma_execute 的 code。
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { collectSvgFiles, validateFile } from './validate-icon.js';

export const DEFAULTS = { size: 16, prefix: 'icons / generated / ', section: 'icon-generator', page: '', color: '#000000' };

function hexToRgb(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) throw new Error(`顏色「${hex}」不是 #RRGGBB：格式錯誤；請改成例如 #000000`);
  const n = parseInt(m[1], 16);
  return { r: ((n >> 16) & 255) / 255, g: ((n >> 8) & 255) / 255, b: (n & 255) / 255 };
}

/** icons: [{ name, svg, description? }] → figma_execute code 字串 */
export function buildFigmaCode(icons, options = {}) {
  const o = { ...DEFAULTS, ...options };
  const payload = icons.map((ic) => ({
    name: ic.name,
    description: ic.description || '',
    svg: ic.svg.replace(/<!--[\s\S]*?-->/g, '').replace(/currentColor/g, o.color).replace(/\s+/g, ' ').trim(),
  }));
  return `const ICONS = ${JSON.stringify(payload)};
const SIZE = ${Number(o.size)};
const PREFIX = ${JSON.stringify(o.prefix)};
const SECTION = ${JSON.stringify(o.section)};
const PAGE = ${JSON.stringify(o.page)};
const COLOR = ${JSON.stringify(hexToRgb(o.color))};
await figma.loadAllPagesAsync();
const page = PAGE ? figma.root.children.find((p) => p.name === PAGE) : figma.currentPage;
if (!page) throw new Error('找不到頁面「' + PAGE + '」：名稱可能不同；請先列出頁面名稱再重試');
await figma.setCurrentPageAsync(page);
let section = page.children.find((n) => n.type === 'SECTION' && n.name === SECTION);
if (!section) {
  const others = page.children.slice();
  section = figma.createSection();
  section.name = SECTION;
  page.appendChild(section);
  section.x = others.length ? Math.max(...others.map((n) => n.x + n.width)) + 200 : 0;
  section.y = others.length ? Math.min(...others.map((n) => n.y)) : 0;
}
const GAP = Math.max(24, SIZE);
const created = [];
const results = [];
try {
  for (const ic of ICONS) {
    const fullName = PREFIX + ic.name;
    const existing = section.findOne((n) => n.type === 'COMPONENT' && n.name === fullName);
    if (existing) { results.push({ name: fullName, id: existing.id, status: '已存在，未覆寫' }); continue; }
    const frame = figma.createNodeFromSvg(ic.svg);
    created.push(frame);
    frame.rescale(SIZE / 24);
    const vec = figma.flatten(frame.children, frame);
    vec.name = 'Vector';
    vec.strokes = [{ type: 'SOLID', color: COLOR }];
    vec.fills = [];
    vec.strokeCap = 'ROUND';
    vec.strokeJoin = 'ROUND';
    vec.constraints = { horizontal: 'SCALE', vertical: 'SCALE' };
    frame.fills = [];
    frame.clipsContent = false;
    const comp = figma.createComponentFromNode(frame);
    comp.name = fullName;
    comp.description = ic.description;
    const index = section.children.filter((n) => n.type === 'COMPONENT').length;
    section.appendChild(comp);
    comp.x = 40 + (index % 8) * (SIZE + GAP);
    comp.y = 40 + Math.floor(index / 8) * (SIZE + GAP);
    results.push({ name: fullName, id: comp.id, status: '已建立', strokeWeight: vec.strokeWeight });
  }
} catch (err) {
  for (const n of created) if (!n.removed) n.remove();
  throw err;
}
const kids = section.children;
section.resizeWithoutConstraints(Math.max(...kids.map((n) => n.x + n.width)) + 40, Math.max(...kids.map((n) => n.y + n.height)) + 40);
figma.viewport.scrollAndZoomIntoView([section]);
return { page: page.name, sectionId: section.id, results };`;
}

function parseArgs(argv) {
  const inputs = [];
  const opts = {};
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i].startsWith('--')) opts[argv[i].slice(2)] = argv[(i += 1)];
    else inputs.push(argv[i]);
  }
  return { inputs, opts };
}

export function loadIcons(inputs) {
  const files = collectSvgFiles(inputs);
  const meta = new Map();
  for (const p of inputs) {
    const m = path.join(fs.statSync(p).isDirectory() ? p : path.dirname(p), 'icons.json');
    if (fs.existsSync(m)) for (const it of JSON.parse(fs.readFileSync(m, 'utf8'))) meta.set(it.name, it);
  }
  const failed = files.map(validateFile).filter((r) => !r.pass);
  if (failed.length) {
    throw new Error(`${failed.map((r) => r.name).join(', ')} 未通過 validate-icon.js：推到 Figma 會帶著錯誤；請先修到 errors 為空`);
  }
  return files.map((f) => {
    const name = path.basename(f, '.svg');
    const m = meta.get(name);
    return { name, svg: fs.readFileSync(f, 'utf8'), description: m ? [m.label, m.metaphor].filter(Boolean).join('：') : '' };
  });
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const { inputs, opts } = parseArgs(process.argv.slice(2));
  if (!inputs.length) {
    console.error('用法：node build-figma-code.js <file.svg|dir> [--size 16] [--prefix "icons / generated / "] [--section "icon-generator"] [--page "<頁面>"] [--color "#000000"]');
    process.exit(2);
  }
  try {
    process.stdout.write(buildFigmaCode(loadIcons(inputs), opts));
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }
}
