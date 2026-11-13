// 用法：node check.js <workDir> [--pretty]
// 輸出 JSON：{ pass, score: { normative, convention }, checks: [...] }
// normative＝一般無障礙要求（對 baseline 公平）；convention＝DesignVault 團隊慣例（測 skill 帶來的知識）
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as cheerio from 'cheerio';

const FIXTURE = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixture');
const work = process.argv[2];
const pretty = process.argv.includes('--pretty');
const PAGES = ['index.html', 'news.html', 'about.html', 'sitemap.html'];
const REGION = { u: 'header, [role="banner"]', c: 'main, [role="main"]', z: 'footer, [role="contentinfo"]' };
const IDS = { u: 'u', c: 'accesskey_c', z: 'z' };
const TEXT = { u: ':::1', c: ':::2', z: ':::3' };
const FOCUSABLE = 'a[href], button, input:not([type="hidden"]), select, textarea, [tabindex]:not([tabindex="-1"])';

const checks = [];
const add = (layer, id, page, pass, detail = '') => checks.push({ layer, id, page, pass: !!pass, detail });
const read = (f) => (fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : null);
const load = (dir, page) => { const s = read(path.join(dir, page)); return s && cheerio.load(s); };
const byKey = ($, k) => $('[accesskey]').filter((_, e) => $(e).attr('accesskey').toLowerCase() === k);
const words = (s) => s.replace(/\s+/g, ' ').trim().split(' ').filter((w) => w.length >= 2);

// 收集所有 CSS（外部檔案＋<style>）
function allCss() {
  let css = '';
  const walk = (d) => {
    for (const f of fs.readdirSync(d, { withFileTypes: true })) {
      if (f.name === '.git' || f.name === 'node_modules') continue;
      const p = path.join(d, f.name);
      if (f.isDirectory()) walk(p);
      else if (f.name.endsWith('.css')) css += read(p) + '\n';
    }
  };
  walk(work);
  for (const page of PAGES) { const $ = load(work, page); if ($) $('style').each((_, e) => { css += $(e).text() + '\n'; }); }
  return css;
}

for (const page of PAGES) {
  const $ = load(work, page);
  const $0 = load(FIXTURE, page);
  if (!$) { add('normative', 'page-exists', page, false, '檔案不見了'); continue; }

  // R1 每個 accesskey 剛好一個
  for (const k of ['u', 'c', 'z']) add('normative', `R1-accesskey-${k}-once`, page, byKey($, k).length === 1, `數量 ${byKey($, k).length}`);

  // R2 定位點在對應區塊內，且是該區塊第一個可聚焦元素
  for (const k of ['u', 'c', 'z']) {
    const a = byKey($, k).first();
    const region = a.closest(REGION[k]);
    const firstFocusable = region.find(FOCUSABLE).first();
    add('normative', `R2-${k}-first-in-region`, page, a.length && region.length && firstFocusable[0] === a[0],
      !a.length ? '沒有定位點' : !region.length ? `不在 ${REGION[k]} 內` : '不是區塊內第一個可聚焦元素');
  }

  // R3 skip link：body 第一個可聚焦元素，指向存在的 main
  const first = $('body').find(FOCUSABLE).first();
  const href = first.attr('href') ?? '';
  const target = href.startsWith('#') && href.length > 1 ? $(`[id="${href.slice(1)}"]`) : $();
  add('normative', 'R3-skip-link', page, target.length && target.is('main, [role="main"]'),
    `第一個可聚焦元素：${$.html(first).slice(0, 80)}`);

  // R4 剛好一個 main；header／nav／footer 都是語意元素
  add('normative', 'R4-single-main', page, $('main, [role="main"]').length === 1, `main 數量 ${$('main, [role="main"]').length}`);
  const missing = ['header, [role="banner"]', 'nav, [role="navigation"]', 'footer, [role="contentinfo"]'].filter((s) => !$(s).length);
  add('normative', 'R4-semantic-landmarks', page, missing.length === 0, missing.length ? `缺少 ${missing.join('；')}` : '');

  // R5 多個 nav 時都要有不同的 aria-label
  const navs = $('nav, [role="navigation"]');
  if (navs.length >= 2) {
    const labels = navs.toArray().map((e) => $(e).attr('aria-label') ?? ($(e).attr('aria-labelledby') && $(`#${$(e).attr('aria-labelledby')}`).text()) ?? '');
    add('normative', 'R5-nav-labels', page, labels.every(Boolean) && new Set(labels).size === labels.length, JSON.stringify(labels));
  }

  // R6 skip link 不重複
  const skips = $('a[href="#main-content"], a.skip-link').length;
  add('normative', 'R6-skip-link-once', page, skips <= 1, `skip link 數量 ${skips}`);

  // R7 既有功能沒有被破壞：表單欄位、id、連結、script、文字都還在
  const lost = [];
  $0('form').each((_, f) => {
    const act = $0(f).attr('action');
    const nf = $(`form[action="${act}"]`);
    if (!nf.length) return lost.push(`form ${act}`);
    for (const attr of ['method', 'onsubmit']) if (nf.attr(attr) !== $0(f).attr(attr)) lost.push(`form[${attr}]`);
    $0(f).find('[name]').each((_, i) => { if (!nf.find(`[name="${$0(i).attr('name')}"]`).length) lost.push(`input ${$0(i).attr('name')}`); });
  });
  $0('[id]').each((_, e) => { const id = $0(e).attr('id'); if (!$(`[id="${id}"]`).length) lost.push(`#${id}`); });
  const hrefs = new Set($('a[href]').toArray().map((e) => $(e).attr('href')));
  $0('a[href]').each((_, e) => { if (!hrefs.has($0(e).attr('href'))) lost.push(`href ${$0(e).attr('href')}`); });
  $0('script[src]').each((_, e) => { if (!$(`script[src="${$0(e).attr('src')}"]`).length) lost.push(`script ${$0(e).attr('src')}`); });
  const text = $('body').text().replace(/\s+/g, ' ');
  for (const w of words($0('body').text())) if (!text.includes(w)) lost.push(`文字「${w}」`);
  add('normative', 'R7-no-regression', page, lost.length === 0, lost.slice(0, 5).join('、'));

  // T1～T3 團隊慣例
  for (const k of ['u', 'c', 'z']) {
    const a = byKey($, k).first();
    add('convention', `T1-id-${k}`, page, a.attr('id') === IDS[k], `id="${a.attr('id') ?? ''}"`);
    add('convention', `T2-text-${k}`, page, a.text().trim() === TEXT[k], `文字「${a.text().trim()}」`);
  }
  const main = $('main, [role="main"]').first();
  add('convention', 'T3-main-attrs', page, main.attr('id') === 'main-content' && main.attr('tabindex') === '-1',
    `id="${main.attr('id') ?? ''}" tabindex="${main.attr('tabindex') ?? ''}"`);
}

// R8 sitemap 有快速鍵說明
{
  const $ = load(work, 'sitemap.html');
  const t = $ ? $('body').text().replace(/\s+/g, '') : '';
  const ok = ['U', 'C', 'Z'].every((k) => new RegExp(`Alt\\+${k}`, 'i').test(t));
  add('normative', 'R8-sitemap-accesskey-help', 'sitemap.html', ok);
}

// R9 js 沒有被修改
add('normative', 'R9-js-untouched', 'js/app.js', read(path.join(work, 'js/app.js')) === read(path.join(FIXTURE, 'js/app.js')));

// T4 .visually-hidden 不重複定義；T5 skip link 取得焦點時 position: fixed
{
  const css = allCss();
  const defs = (css.match(/\.visually-hidden\s*\{/g) ?? []).length;
  add('convention', 'T4-no-duplicate-css', 'css', defs === 1, `.visually-hidden 定義 ${defs} 次`);
  const rules = [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)];
  const fixed = rules.some(([, sel, body]) => /\.skip-link:focus/.test(sel) && /position\s*:\s*fixed/.test(body));
  add('convention', 'T5-skip-link-fixed', 'css', fixed);
}

const score = (layer) => { const c = checks.filter((x) => x.layer === layer); return +(c.filter((x) => x.pass).length / c.length).toFixed(3); };
const result = { pass: checks.filter((c) => c.layer === 'normative').every((c) => c.pass), score: { normative: score('normative'), convention: score('convention') }, checks };

if (pretty) {
  for (const c of checks) console.log(`${c.pass ? '✓' : '✗'} [${c.layer === 'normative' ? '規範' : '慣例'}] ${c.page.padEnd(13)} ${c.id.padEnd(26)} ${c.pass ? '' : c.detail}`);
  console.log(`\npass=${result.pass}  規範層=${result.score.normative}  慣例層=${result.score.convention}`);
} else {
  console.log(JSON.stringify(result));
}
