/**
 * build-figma-code.unit.test.js
 *
 * 驗證 build-figma-code.js 產出的 figma_execute 程式碼：語法可解析、參數正確注入、
 * 未通過驗證的 SVG 會被拒絕。並以假 figma 物件跑一次，確認建立、略過與失敗清理三條路徑。
 *
 * Execute: node --test .github/skills/icon-generator/tests/*.test.js
 */

import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { buildFigmaCode, loadIcons } from '../scripts/build-figma-code.js';

const AsyncFunction = Object.getPrototypeOf(async () => {}).constructor;
const SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10" /></svg>';

/** 最小可用的假 figma 物件，只實作程式碼用到的 API */
function fakeFigma({ pageName = 'Page 3', existing = [], failOn = '' } = {}) {
  let id = 0;
  const node = (type, props = {}) => {
    const n = { id: `0:${(id += 1)}`, type, name: '', x: 0, y: 0, width: 24, height: 24, children: [], removed: false, ...props };
    n.appendChild = (c) => { c.parent?.children && (c.parent.children = c.parent.children.filter((k) => k !== c)); c.parent = n; n.children.push(c); };
    n.remove = () => { n.removed = true; if (n.parent) n.parent.children = n.parent.children.filter((k) => k !== n); };
    n.findOne = (fn) => n.children.find(fn) || null;
    n.rescale = (k) => { n.width *= k; n.height *= k; };
    n.resizeWithoutConstraints = (w, h) => { n.width = w; n.height = h; };
    return n;
  };
  const page = node('PAGE', { name: pageName });
  const section = node('SECTION', { name: 'icon-generator' });
  for (const name of existing) section.appendChild(node('COMPONENT', { name }));
  if (existing.length) page.appendChild(section);
  const figma = {
    root: { children: [page] },
    currentPage: page,
    loadAllPagesAsync: async () => {},
    setCurrentPageAsync: async (p) => { figma.currentPage = p; },
    createSection: () => node('SECTION'),
    createNodeFromSvg: (svg) => {
      const f = node('FRAME');
      page.appendChild(f);
      f.appendChild(node('ELLIPSE'));
      f.svg = svg;
      return f;
    },
    flatten: (kids, parent) => { if (failOn && parent.svg.includes(failOn)) throw new Error('模擬失敗'); const v = node('VECTOR', { strokeWeight: 2 }); parent.children = []; parent.appendChild(v); return v; },
    createComponentFromNode: (f) => { f.type = 'COMPONENT'; return f; },
    viewport: { scrollAndZoomIntoView: () => {} },
  };
  return { figma, page };
}

const run = (code, figma) => new AsyncFunction('figma', code)(figma);

describe('buildFigmaCode', () => {
  test('產出的程式碼可解析，且注入 size、prefix、page', () => {
    const code = buildFigmaCode([{ name: 'ring', svg: SVG }], { size: 20, page: 'Icons' });
    assert.doesNotThrow(() => new AsyncFunction('figma', code));
    assert.match(code, /const SIZE = 20;/);
    assert.match(code, /const PAGE = "Icons";/);
    assert.match(code, /icons \/ generated \//);
  });

  test('currentColor 換成指定顏色', () => {
    const code = buildFigmaCode([{ name: 'ring', svg: SVG }], { color: '#112233' });
    assert.doesNotMatch(code, /currentColor/);
    assert.match(code, /#112233/);
  });

  test('顏色格式錯誤時拋出可診斷錯誤', () => {
    assert.throws(() => buildFigmaCode([{ name: 'ring', svg: SVG }], { color: 'red' }), /#RRGGBB/);
  });

  test('建立 component：16px、單一 Vector、放在 Section 內', async () => {
    const { figma, page } = fakeFigma();
    const r = await run(buildFigmaCode([{ name: 'ring', svg: SVG }], { page: 'Page 3' }), figma);
    assert.equal(r.results[0].status, '已建立');
    const section = page.children.find((n) => n.type === 'SECTION');
    const comp = section.children.find((n) => n.type === 'COMPONENT');
    assert.equal(comp.name, 'icons / generated / ring');
    assert.equal(comp.width, 16);
    assert.deepEqual(comp.children.map((c) => c.name), ['Vector']);
    assert.equal(comp.children[0].strokeCap, 'ROUND');
  });

  test('同名 component 已存在時略過不覆寫', async () => {
    const { figma } = fakeFigma({ existing: ['icons / generated / ring'] });
    const r = await run(buildFigmaCode([{ name: 'ring', svg: SVG }], { page: 'Page 3' }), figma);
    assert.equal(r.results[0].status, '已存在，未覆寫');
  });

  test('失敗時刪除本次建立的半成品', async () => {
    const { figma, page } = fakeFigma({ failOn: 'r="10"' });
    await assert.rejects(run(buildFigmaCode([{ name: 'ring', svg: SVG }], { page: 'Page 3' }), figma), /模擬失敗/);
    assert.equal(page.children.filter((n) => n.type === 'FRAME').length, 0);
  });

  test('找不到頁面時拋出可診斷錯誤', async () => {
    const { figma } = fakeFigma();
    await assert.rejects(run(buildFigmaCode([{ name: 'ring', svg: SVG }], { page: '不存在' }), figma), /找不到頁面/);
  });
});

describe('loadIcons', () => {
  test('讀入 icons.json 的 label 與 metaphor 當 description', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'icon-generator-'));
    fs.writeFileSync(path.join(dir, 'ring.svg'), SVG);
    fs.writeFileSync(path.join(dir, 'icons.json'), JSON.stringify([{ name: 'ring', label: '圓環', metaphor: '一個圓' }]));
    const [icon] = loadIcons([dir]);
    assert.equal(icon.description, '圓環：一個圓');
    fs.rmSync(dir, { recursive: true, force: true });
  });

  test('未通過驗證的 SVG 會被拒絕', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'icon-generator-'));
    fs.writeFileSync(path.join(dir, 'bad.svg'), SVG.replace('stroke-width="2"', 'stroke-width="1"'));
    assert.throws(() => loadIcons([dir]), /未通過 validate-icon\.js/);
    fs.rmSync(dir, { recursive: true, force: true });
  });
});
