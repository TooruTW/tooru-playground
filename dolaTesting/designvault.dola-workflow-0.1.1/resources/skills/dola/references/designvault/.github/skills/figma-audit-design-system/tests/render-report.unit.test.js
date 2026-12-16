/**
 * render-report.unit.test.js
 *
 * 驗證 render-report.js 的資料檢查、模板嵌入、檔名與不覆蓋規則。
 *
 * Execute: node --test .github/skills/figma-audit-design-system/tests/*.test.js
 */

import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import {
  validateReport, buildHtml, slugify, resolveOutputPath, renderReport, TEMPLATE_PATH, PLACEHOLDER,
} from '../scripts/render-report.js';

const minimal = () => ({
  file: { name: '樹保人員考證', fileKey: '2bKmvnUSlM86qNtTOCbzxI' },
  auditedAt: '2026-10-29',
  scope: { label: '設計稿 / 元件 section' },
  dimensions: [{ key: 'components', label: '元件與命名' }],
  findings: [
    { id: 'CMP-01', dimension: 'components', severity: 'high', title: '26 個 detach 的 btn', evidence: [{ nodeId: '1113:6268', nodeName: 'btn', frameName: 'UI03-2', value: 'FRAME' }], evidenceTotal: 26 },
  ],
});

describe('validateReport', () => {
  test('最小可用資料通過', () => {
    assert.deepEqual(validateReport(minimal()), []);
  });

  test('沒有問題時 findings 可以是空陣列', () => {
    const d = minimal(); d.findings = [];
    assert.deepEqual(validateReport(d), []);
  });

  test('finding 的 dimension 必須已定義', () => {
    const d = minimal(); d.findings[0].dimension = 'a11y';
    assert.ok(validateReport(d).some((e) => e.includes('a11y') && e.includes('不在 dimensions')));
  });

  test('severity 只接受四個等級', () => {
    const d = minimal(); d.findings[0].severity = 'block';
    assert.ok(validateReport(d).some((e) => e.includes('severity')));
  });

  test('finding id 不可重複', () => {
    const d = minimal(); d.findings.push({ ...d.findings[0] });
    assert.ok(validateReport(d).some((e) => e.includes('id 重複')));
  });

  test('日期格式、範圍、分數範圍都要檢查', () => {
    const d = minimal();
    d.auditedAt = '10/29';
    delete d.scope.label;
    d.dimensions[0].score = 120;
    const errors = validateReport(d);
    assert.ok(errors.some((e) => e.includes('auditedAt')));
    assert.ok(errors.some((e) => e.includes('scope.label')));
    assert.ok(errors.some((e) => e.includes('0–100')));
  });

  test('面板 type 必須是支援的類型', () => {
    const d = minimal(); d.panels = [{ type: 'pie', title: '圓餅' }];
    assert.ok(validateReport(d).some((e) => e.includes('panels[0]')));
  });

  test('非物件直接回報', () => {
    assert.equal(validateReport(null).length, 1);
  });

  test('欄位型別錯誤時回報中文錯誤，不丟例外', () => {
    const d = { ...minimal(), panels: {}, overall: null, strengths: 'x' };
    const errors = validateReport(d);
    assert.ok(errors.some((e) => e.includes('panels 不是陣列')));
    assert.ok(errors.some((e) => e.includes('overall.score')));
    assert.ok(errors.some((e) => e.includes('strengths 不是陣列')));
  });

  test('面板缺必要資料時擋下，避免報告後半段渲染中斷', () => {
    const d = minimal();
    d.panels = [
      { type: 'bars', title: '缺 rows' },
      { type: 'contrast', title: '比值不是數字', rows: [{ fg: '#000', bg: '#fff', ratio: '4.5', required: 4.5 }] },
      { type: 'table', title: '列不是陣列', columns: ['a'], rows: ['x'] },
    ];
    const errors = validateReport(d);
    assert.ok(errors.some((e) => e.startsWith('panels[0]（bars）缺少 rows')));
    assert.ok(errors.some((e) => e.startsWith('panels[1]（contrast）rows 有項目格式錯誤')));
    assert.ok(errors.some((e) => e.startsWith('panels[2]（table）rows 有項目格式錯誤')));
  });

  test('evidence、priorities、notApplicable 的項目必須是物件', () => {
    const d = { ...minimal(), priorities: ['先修 btn'], notApplicable: [null] };
    d.findings[0].evidence = [null];
    const errors = validateReport(d);
    assert.ok(errors.some((e) => e.includes('CMP-01') && e.includes('evidence 格式錯誤')));
    assert.ok(errors.some((e) => e.startsWith('priorities 有項目格式錯誤')));
    assert.ok(errors.some((e) => e.startsWith('notApplicable 有項目格式錯誤')));
  });

  test('五種面板資料齊全時通過', () => {
    const d = minimal();
    d.panels = [
      { type: 'bars', title: 'b', rows: [{ label: 'a', value: 1 }] },
      { type: 'stack', title: 's', segments: [{ label: 'a', value: 1, tone: 'pass' }] },
      { type: 'kpis', title: 'k', items: [{ label: 'a', value: 1 }] },
      { type: 'table', title: 't', columns: ['a'], rows: [['1']] },
      { type: 'contrast', title: 'c', rows: [{ fg: '#000', bg: '#fff', ratio: 21, required: 4.5 }] },
    ];
    assert.deepEqual(validateReport(d), []);
  });
});

describe('buildHtml', () => {
  test('模板含佔位符，產出後被資料取代', () => {
    const tpl = fs.readFileSync(TEMPLATE_PATH, 'utf8');
    assert.ok(tpl.includes(PLACEHOLDER));
    const html = buildHtml(minimal());
    assert.ok(!html.includes(PLACEHOLDER));
    assert.ok(html.includes('CMP-01'));
  });

  test('資料中的 </script> 不會提前結束 script', () => {
    const d = minimal(); d.findings[0].title = '</script><script>alert(1)</script>';
    const html = buildHtml(d);
    assert.equal(html.match(/<\/script>/g).length, 1);
    const json = html.slice(html.indexOf('const D = ') + 10, html.indexOf(';\nconst $'));
    assert.equal(JSON.parse(json).findings[0].title, d.findings[0].title);
  });

  test('U+2028／U+2029 轉成跳脫序列，解析後還原', () => {
    const d = minimal(); d.findings[0].title = `第一行${String.fromCharCode(0x2028)}第二行${String.fromCharCode(0x2029)}`;
    const html = buildHtml(d);
    assert.ok(!html.includes(String.fromCharCode(0x2028)));
    assert.ok(!html.includes(String.fromCharCode(0x2029)));
    const json = html.slice(html.indexOf('const D = ') + 10, html.indexOf(';\nconst $'));
    assert.equal(JSON.parse(json).findings[0].title, d.findings[0].title);
  });

  test('資料含 $& 等取代字元時原樣保留', () => {
    const d = minimal(); d.findings[0].title = '價格 $& $1';
    assert.ok(buildHtml(d).includes('價格 $& $1'));
  });

  test('模板不依賴外部 CDN 或網路字型', () => {
    const tpl = fs.readFileSync(TEMPLATE_PATH, 'utf8');
    assert.ok(!/<link[^>]+href="https?:/i.test(tpl));
    assert.ok(!/<script[^>]+src=/i.test(tpl));
    assert.ok(!/@import\s+url\(/i.test(tpl));
  });

  test('模板提供自動／淺色／深色切換，手動選擇優先於系統設定', () => {
    const tpl = fs.readFileSync(TEMPLATE_PATH, 'utf8');
    for (const c of ['auto', 'light', 'dark']) assert.ok(tpl.includes(`data-theme-choice="${c}"`));
    assert.ok(tpl.includes(':root:not([data-theme="light"])'));
    assert.ok(tpl.includes(':root[data-theme="dark"]'));
  });

  test('列印時覆蓋深色變數，放在深色規則之後', () => {
    const tpl = fs.readFileSync(TEMPLATE_PATH, 'utf8');
    const print = tpl.indexOf('@media print');
    assert.ok(print > tpl.lastIndexOf(':root[data-theme="dark"]'));
    const block = tpl.slice(print, tpl.indexOf('.theme-switch{display:none}', print));
    assert.ok(block.includes(':root:not([data-theme]),:root[data-theme]'));
    assert.ok(block.includes('--fg:#17221c'));
    assert.ok(block.includes('--bg:#f4f6f4'));
  });

  test('篩選按鈕帶數量，且會套用另一組篩選', () => {
    const tpl = fs.readFileSync(TEMPLATE_PATH, 'utf8');
    assert.ok(tpl.includes('<span class="c"></span></button>'));
    assert.ok(tpl.includes('function updateChipCounts()'));
    assert.ok(/renderFindings\(\) \{\s*updateChipCounts\(\);/.test(tpl));
  });

  test('模板缺佔位符時丟出錯誤', () => {
    assert.throws(() => buildHtml(minimal(), '<html></html>'), /佔位符/);
  });
});

describe('slugify 與 resolveOutputPath', () => {
  test('保留中英數，其他轉連字號', () => {
    assert.equal(slugify('樹保人員考證 / 設計稿'), '樹保人員考證-設計稿');
    assert.equal(slugify('  Admin Kit v2!! '), 'admin-kit-v2');
    assert.equal(slugify(''), 'figma-audit');
  });

  test('預設寫到 output/figma-audits，用日期加目標命名', () => {
    const p = resolveOutputPath({ ...minimal(), target: '樹保 設計稿' }, '/repo', () => false);
    assert.equal(p, path.join('/repo', 'output', 'figma-audits', '2026-10-29-樹保-設計稿.html'));
  });

  test('同名檔存在時加流水號，不覆蓋', () => {
    const taken = new Set([
      path.join('/repo', 'output', 'figma-audits', '2026-10-29-樹保人員考證.html'),
      path.join('/repo', 'output', 'figma-audits', '2026-10-29-樹保人員考證-2.html'),
    ]);
    const p = resolveOutputPath(minimal(), '/repo', (c) => taken.has(c));
    assert.ok(p.endsWith('2026-10-29-樹保人員考證-3.html'));
  });
});

describe('renderReport', () => {
  test('寫出檔案並回傳路徑；資料錯誤時不寫檔', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'figma-audit-'));
    try {
      const good = path.join(tmp, 'good.json');
      fs.writeFileSync(good, JSON.stringify(minimal()));
      const out = renderReport(good, { root: tmp });
      assert.ok(fs.existsSync(out));
      assert.ok(out.startsWith(path.join(tmp, 'output', 'figma-audits')));

      const bad = path.join(tmp, 'bad.json');
      fs.writeFileSync(bad, JSON.stringify({ ...minimal(), findings: 'x' }));
      assert.throws(() => renderReport(bad, { root: tmp }), /findings/);
      assert.equal(fs.readdirSync(path.join(tmp, 'output', 'figma-audits')).length, 1);

      const fixed = path.join(tmp, 'fixed.html');
      assert.equal(renderReport(good, { out: fixed }), fixed);
      assert.equal(renderReport(good, { out: fixed }), path.join(tmp, 'fixed-2.html'));
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});
