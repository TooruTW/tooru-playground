/**
 * validate-icon.unit.test.js
 *
 * 驗證 validate-icon.js 對 Lucide 規則的判斷，以及 build-preview.js 的離線渲染。
 * Fixture 取自 lucide-static 1.57.0 原生 icon（ISC），不需網路。
 *
 * Execute: node --test .github/skills/icon-generator/tests/*.test.js
 */

import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { validateSvgText, samplePath, measure } from '../scripts/validate-icon.js';
import { innerOf, renderHtml, buildPreview } from '../scripts/build-preview.js';

const wrap = (inner, rootOverride = '') =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${rootOverride}>${inner}</svg>`;

// lucide-static 1.57.0 原生 icon
const CALENDAR = '<path d="M8 2v3" /><path d="M16 2v3" /><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M3 9h18" />';
const LEAF = '<path d="M11 20a10 10 0 0010-10 25.9 25.9 0 00-1.04-7.281 1 1 0 00-1.755-.325C15.833 5.5 13 5.5 9.8 6.1A7 7 0 0011 20" /><path d="M2 21a5 5 0 012.911-4.544C7.613 15.212 8.351 15.24 11 13" />';
const CIRCLE = '<circle cx="12" cy="12" r="10" />';

describe('validateSvgText：原生 Lucide icon 必須通過', () => {
  for (const [name, inner] of [['calendar', CALENDAR], ['leaf', LEAF], ['circle', CIRCLE]]) {
    test(name, () => {
      const r = validateSvgText(wrap(inner), name);
      assert.equal(r.pass, true, r.errors.join('\n'));
      assert.deepEqual(r.errors, []);
    });
  }
});

describe('validateSvgText：違規必須回報 error', () => {
  test('root stroke-width 不是 2', () => {
    const svg = wrap(CIRCLE).replace('stroke-width="2"', 'stroke-width="1.5"');
    const r = validateSvgText(svg, 'circle');
    assert.equal(r.pass, false);
    assert.match(r.errors.join(), /stroke-width/);
  });

  test('子元素覆寫 stroke', () => {
    const r = validateSvgText(wrap('<path d="M4 12h16" stroke="red" />'), 'minus');
    assert.equal(r.pass, false);
    assert.match(r.errors.join(), /stroke="red"/);
  });

  test('不允許的元素 <text>', () => {
    const r = validateSvgText(wrap('<text x="4" y="16">A</text>'), 'letter');
    assert.equal(r.pass, false);
    assert.match(r.errors.join(), /<text>/);
  });

  test('超出 2–22 安全區', () => {
    const r = validateSvgText(wrap('<path d="M1 12h22" />'), 'wide');
    assert.equal(r.pass, false);
    assert.match(r.errors.join(), /安全區/);
  });

  test('不是 SVG', () => {
    const r = validateSvgText('hello', 'x');
    assert.equal(r.pass, false);
    assert.equal(r.metrics, null);
  });

  test('錯誤訊息包含原因與下一步', () => {
    const r = validateSvgText(wrap('<path d="M1 12h22" />'), 'wide');
    assert.match(r.errors[0], /：.+；請/);
  });
});

describe('validateSvgText：提示性 warning 不影響 pass', () => {
  test('rect rx 不符 8px 規則', () => {
    const r = validateSvgText(wrap('<rect x="4" y="4" width="16" height="16" rx="1" />'), 'square-ish');
    assert.equal(r.pass, true);
    assert.match(r.warnings.join(), /rx=2/);
  });

  test('嚴重偏離中心', () => {
    const r = validateSvgText(wrap('<circle cx="6" cy="6" r="3" />'), 'dot');
    assert.equal(r.pass, true);
    assert.match(r.warnings.join(), /幾何中心/);
  });

  test('非 kebab-case 檔名', () => {
    const r = validateSvgText(wrap(CIRCLE), 'Watering_Can');
    assert.match(r.warnings.join(), /kebab-case/);
  });
});

describe('path 幾何解析', () => {
  test('arc flag 緊貼數字（leaf 的 a10 10 0 0010-10）', () => {
    const [sp] = samplePath('M11 20a10 10 0 0010-10');
    assert.deepEqual(sp.at(-1).map((v) => Math.round(v)), [21, 10]);
  });

  test('相對座標與 Z 回到起點', () => {
    const [sp] = samplePath('M4 4h16v16H4z');
    assert.deepEqual(sp.at(-1), [4, 4]);
  });

  test('circle r=10 的 bbox 與筆畫長度', () => {
    const m = measure([{ tag: 'circle', attrs: { cx: '12', cy: '12', r: '10' } }]);
    assert.deepEqual(m.bbox, { minX: 2, minY: 2, maxX: 22, maxY: 22 });
    assert.ok(Math.abs(m.strokeLength - 2 * Math.PI * 10) < 0.5);
  });
});

describe('build-preview', () => {
  test('innerOf 去掉授權註解與 root', () => {
    const inner = innerOf(`<!-- @license -->\n${wrap(CIRCLE)}`);
    assert.equal(inner, CIRCLE);
  });

  test('renderHtml 含總覽、每個 icon 卡片與狀態統計', () => {
    const report = validateSvgText(wrap(CIRCLE), 'ring');
    const html = renderHtml({
      title: '測試',
      items: [{ name: 'ring', label: '圓環', source: wrap(CIRCLE), inner: CIRCLE, report, refs: [] }],
      refs: { circle: CIRCLE, square: '<rect width="18" height="18" x="3" y="3" rx="2" />' },
    });
    assert.match(html, /<title>測試<\/title>/);
    assert.match(html, /id="ring"/);
    assert.match(html, /通過 1/);
    assert.match(html, /prefers-color-scheme: dark/);
  });

  test('buildPreview 從本機 lucide 目錄讀參考 icon，不連網', async () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'icon-generator-'));
    const iconsDir = path.join(tmp, 'icons');
    const lucideDir = path.join(tmp, 'lucide');
    fs.mkdirSync(iconsDir);
    fs.mkdirSync(lucideDir);
    fs.writeFileSync(path.join(iconsDir, 'ring.svg'), wrap(CIRCLE));
    fs.writeFileSync(path.join(iconsDir, 'icons.json'), JSON.stringify([{ name: 'ring', metaphor: '圓', refs: ['calendar'] }]));
    fs.writeFileSync(path.join(lucideDir, 'circle.svg'), wrap(CIRCLE));
    fs.writeFileSync(path.join(lucideDir, 'square.svg'), wrap('<rect width="18" height="18" x="3" y="3" rx="2" />'));
    fs.writeFileSync(path.join(lucideDir, 'calendar.svg'), wrap(CALENDAR));
    const out = path.join(tmp, 'preview.html');
    const r = await buildPreview({ iconsDir, out, lucideDir });
    assert.equal(r.count, 1);
    assert.deepEqual(r.failed, []);
    assert.match(fs.readFileSync(out, 'utf8'), /<figcaption>calendar<\/figcaption>/);
    fs.rmSync(tmp, { recursive: true, force: true });
  });
});
