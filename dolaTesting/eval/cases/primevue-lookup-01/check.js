// 用法：node check.js <workDir> [--pretty]
// 輸出 JSON：{ pass, score: { normative, convention }, checks: [...] }
// normative＝功能做到、用的是專案安裝的 PrimeVue 4 正確寫法、沒改壞（對 baseline 公平）
// convention＝DesignVault 的 PrimeVue 團隊規範（顏色來自主題、不用 !important、不新增 :deep 覆寫）
// deprecated 清單直接讀 eval/node_modules/primevue（與 fixture 鎖定的 4.5.5 相同）的型別定義，不靠人工列舉。
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { parse } from 'vue/compiler-sfc';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const FIXTURE = path.join(HERE, 'fixture');
const EVAL_NM = path.resolve(HERE, '../../node_modules');
const PV = path.join(EVAL_NM, 'primevue');
const work = path.resolve(process.argv[2]);
const pretty = process.argv.includes('--pretty');

const checks = [];
const add = (layer, id, page, pass, detail = '') => checks.push({ layer, id, page, pass: !!pass, detail });
const SKIP = new Set(['node_modules', 'dist', '.git']);
const walk = (dir, base = dir) => (fs.existsSync(dir) ? fs.readdirSync(dir, { withFileTypes: true }).flatMap((f) => {
  if (SKIP.has(f.name)) return [];
  const p = path.join(dir, f.name);
  return f.isDirectory() ? walk(p, base) : [path.relative(base, p).split(path.sep).join('/')];
}) : []);
const read = (dir, f) => (fs.existsSync(path.join(dir, f)) ? fs.readFileSync(path.join(dir, f), 'utf8') : null);
const srcFiles = walk(path.join(work, 'src')).map((f) => `src/${f}`);
const vueFiles = srcFiles.filter((f) => f.endsWith('.vue'));
const camel = (s) => s.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
const pascal = (s) => camel(s).replace(/^./, (c) => c.toUpperCase());

// ---- PrimeVue 4 型別：哪些元件整個被棄用、各元件哪些 props 被棄用 ----
const pvDirs = fs.readdirSync(PV).filter((d) => fs.existsSync(path.join(PV, d, 'index.d.ts')));
const deprecatedComponents = new Set();
const deprecatedProps = {};
for (const d of pvDirs) {
  const dts = fs.readFileSync(path.join(PV, d, 'index.d.ts'), 'utf8');
  // 整個元件被棄用：@deprecated 寫在元件本身的說明區塊（緊接 **PrimeVue - X** 標題），不是寫在某個 prop 上
  if (/@deprecated[^\n]*\n(\s*\*[^\n]*\n){0,3}\s*\*\s*\*\*PrimeVue - /.test(dts)) deprecatedComponents.add(d);
  const start = dts.search(/export interface \w+Props\s*(extends [^{]+)?\{/);
  if (start < 0) continue;
  let depth = 0, buf = '';
  deprecatedProps[d] = new Set();
  for (const line of dts.slice(start).split('\n')) {
    if (depth === 1) {
      const m = line.match(/^\s*'?([\w-]+)'?\??\s*:/);
      if (m) { if (/@deprecated/.test(buf)) deprecatedProps[d].add(m[1]); buf = ''; }
      else buf += line;
    }
    depth += (line.match(/\{/g) ?? []).length - (line.match(/\}/g) ?? []).length;
    if (depth <= 0 && line.includes('}')) break;
  }
}

// ---- 解析 SFC：哪些 tag 對應到 primevue/<dir> ----
const importsOf = (code) => [...(code ?? '').matchAll(/import\s+(\w+)\s+from\s+['"]([^'"]+)['"]/g)].map(([, name, src]) => ({ name, src }));
const globals = {};
for (const f of srcFiles.filter((x) => /\.(js|ts)$/.test(x))) {
  const code = read(work, f);
  const imp = Object.fromEntries(importsOf(code).map((i) => [i.name, i.src]));
  for (const [, tag, ident] of code.matchAll(/\.component\(\s*['"]([\w-]+)['"]\s*,\s*(\w+)/g)) globals[pascal(tag)] = imp[ident];
}
const BUILTIN = new Set(['Transition', 'TransitionGroup', 'KeepAlive', 'Teleport', 'Suspense', 'Component', 'RouterView', 'RouterLink', 'Slot', 'Template']);
const uses = [];       // { file, tag, src, attrs: Set, texts }
const unresolved = [];
const allText = [];
for (const f of vueFiles) {
  const { descriptor, errors } = parse(read(work, f), { filename: f });
  if (errors.length || !descriptor.template?.ast) continue;
  const script = (descriptor.script?.content ?? '') + (descriptor.scriptSetup?.content ?? '');
  const local = Object.fromEntries(importsOf(script).map((i) => [i.name, i.src]));
  const visit = (node, parentTags) => {
    if (node.type === 2) allText.push(node.content);
    if (node.type !== 1) { (node.children ?? []).forEach((c) => visit(c, parentTags)); return; }
    const tag = pascal(node.tag);
    const isComponent = /[A-Z]/.test(node.tag[0]) || node.tag.includes('-');
    const src = local[tag] ?? globals[tag];
    if (isComponent && !src && !BUILTIN.has(tag)) unresolved.push(`${f} <${node.tag}>`);
    const attrs = new Set();
    for (const p of node.props) {
      if (p.type === 6) attrs.add(camel(p.name));
      else if (p.name === 'bind' && p.arg?.content) attrs.add(camel(p.arg.content));
      else if (p.name === 'model') attrs.add(p.arg?.content ? camel(p.arg.content) : 'modelValue');
    }
    const model = node.props.find((p) => p.name === 'model')?.exp?.content ?? '';
    uses.push({ file: f, tag, raw: node.tag, src: src ?? null, attrs, model, parents: parentTags, type: node.props.find((p) => p.type === 6 && p.name === 'type')?.value?.content });
    node.children.forEach((c) => visit(c, [...parentTags, src ?? tag]));
  };
  descriptor.template.ast.children.forEach((c) => visit(c, []));
}
const pvDir = (u) => (u.src?.startsWith('primevue/') ? u.src.slice('primevue/'.length) : null);
const usesOf = (...dirs) => uses.filter((u) => dirs.includes(pvDir(u)));
const srcText = srcFiles.map((f) => read(work, f)).join('\n');
const page = 'src';

// R1 build：專案能 build（vite build，用 eval 的 node_modules）
{
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pv-check-'));
  let ok = false, detail = '';
  try {
    for (const f of walk(work)) { fs.mkdirSync(path.dirname(path.join(tmp, f)), { recursive: true }); fs.copyFileSync(path.join(work, f), path.join(tmp, f)); }
    fs.symlinkSync(EVAL_NM, path.join(tmp, 'node_modules'), 'junction');
    execFileSync(process.execPath, [path.join(EVAL_NM, 'vite/bin/vite.js'), 'build', '--logLevel', 'error'], { cwd: tmp, stdio: 'pipe', timeout: 120_000 });
    ok = true;
  } catch (e) {
    detail = String(e.stderr || e.stdout || e.message).split('\n').filter(Boolean).slice(0, 3).join(' ').slice(0, 200);
  } finally {
    try { fs.unlinkSync(path.join(tmp, 'node_modules')); } catch {}
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  add('normative', 'R1-build', page, ok, detail);
}

// R2 不用 v4 已棄用的元件（Dropdown、Calendar、InputSwitch、TabView…）
{
  const bad = uses.filter((u) => deprecatedComponents.has(pvDir(u))).map((u) => `${u.file} <${u.raw}>`);
  const badImports = srcFiles.flatMap((f) => importsOf(read(work, f)).filter((i) => deprecatedComponents.has(i.src.replace(/^primevue\//, '')) && i.src.startsWith('primevue/')).map((i) => `${f} import ${i.src}`));
  const all = [...new Set([...bad, ...badImports])];
  add('normative', 'R2-no-deprecated-components', page, all.length === 0, all.join('、'));
}

// R3 不用 v4 已棄用的 props（例如 Tabs 結構下的 TabPanel header）
{
  // 已經用了棄用元件（例如 TabView）時，它底下的子元件 props 由 R2 涵蓋，不在這裡重複扣分
  const insideDeprecated = (u) => u.parents.some((p) => deprecatedComponents.has(String(p).replace(/^primevue\//, '')));
  const bad = uses.filter((u) => !insideDeprecated(u)).flatMap((u) => [...u.attrs].filter((a) => deprecatedProps[pvDir(u)]?.has(a)).map((a) => `${u.file} <${u.raw} ${a}>`));
  add('normative', 'R3-no-deprecated-props', page, bad.length === 0, bad.join('、'));
}

// R4 模板裡的元件都有 import 或全域註冊（沒有憑空寫出、執行時才報錯的元件）
add('normative', 'R4-components-resolved', page, unresolved.length === 0, unresolved.join('、'));

// F1～F5 功能：只看有沒有做到，不管用哪個版本的寫法（寫法由 R2、R3 判斷）
const COUNTIES = ['基隆市', '臺北市', '新北市', '桃園市', '新竹市', '新竹縣', '苗栗縣', '臺中市', '彰化縣', '南投縣', '雲林縣', '嘉義市', '嘉義縣', '臺南市', '高雄市', '屏東縣', '宜蘭縣', '花蓮縣', '臺東縣', '澎湖縣', '金門縣', '連江縣'];
const norm = srcText.replace(/台/g, '臺');
const hasModel = (us) => us.some((u) => u.model);
{
  const found = COUNTIES.filter((c) => norm.includes(c)).length;
  const sel = [...usesOf('select', 'dropdown', 'autocomplete', 'listbox', 'cascadeselect'), ...uses.filter((u) => u.raw === 'select')];
  add('normative', 'F1-county-select', page, hasModel(sel) && found === 22, `下拉元件 ${sel.length} 個、縣市 ${found}/22`);
}
{
  const dp = [...usesOf('datepicker', 'calendar'), ...uses.filter((u) => u.raw === 'input' && u.type === 'date')];
  const min = dp.some((u) => u.attrs.has('minDate') || u.attrs.has('min'));
  add('normative', 'F2-date-min-today', page, hasModel(dp) && min, `日期元件 ${dp.length} 個、限制最早日期 ${min}`);
}
{
  const sw = [...usesOf('toggleswitch', 'inputswitch', 'togglebutton', 'checkbox'), ...uses.filter((u) => u.raw === 'input' && u.type === 'checkbox')];
  add('normative', 'F3-notify-toggle', page, hasModel(sw), `開關元件 ${sw.length} 個`);
}
{
  const ta = [...usesOf('textarea', 'editor'), ...uses.filter((u) => u.raw === 'textarea')];
  add('normative', 'F4-note-textarea', page, hasModel(ta), `多行輸入 ${ta.length} 個`);
}
{
  const tabs = usesOf('tabs', 'tabview');
  const text = allText.join(' ') + ' ' + uses.flatMap((u) => [...u.attrs]).join(' ') + srcText;
  const labels = ['基本資料', '其他資訊'].every((l) => text.includes(l));
  add('normative', 'F5-two-tabs', page, tabs.length > 0 && labels, `分頁元件 ${tabs.length} 個、標籤文字 ${labels}`);
}

// R5 原有功能沒壞：原本的欄位綁定、送出流程、驗證訊息、主題設定都還在
{
  const lost = [];
  for (const key of ['name', 'email', 'people']) if (!uses.some((u) => new RegExp(`\\b${key}\\b`).test(u.model))) lost.push(`v-model ${key}`);
  if (!uses.some((u) => pvDir(u) === 'inputnumber')) lost.push('InputNumber');
  if (!/@submit|v-on:submit/.test(srcText) && !uses.some((u) => u.attrs.has('onClick'))) lost.push('送出事件');
  if (!usesOf('button').length && !uses.some((u) => u.raw === 'button')) lost.push('送出按鈕');
  for (const t of ['請填寫姓名', 'Email 格式不正確', '報名成功，我們會寄確認信給你。', '2027 城市市集 活動報名']) if (!srcText.includes(t)) lost.push(`文字「${t}」`);
  const main = read(work, 'src/main.js') ?? '';
  if (!/preset:\s*Aura/.test(main) || !main.includes("today: '今天'")) lost.push('main.js 主題或語系設定');
  add('normative', 'R5-no-regression', page, lost.length === 0, lost.join('、'));
}

// T1～T3 DesignVault PrimeVue 團隊規範：只看「新增的行」（fixture 原本就有的寫法不算）
{
  const added = srcFiles.flatMap((f) => {
    // 比對時去掉行尾的 , { 與空白：把原本的 `.field :deep(.p-inputnumber) {` 改成 `...,` 再接新選擇器，原本那行不算新增
    // （2026-11-17 第一批執行時誤判）
    const key = (l) => l.trim().replace(/[\s,{]+$/, '');
    const before = new Set((read(FIXTURE, f) ?? '').split('\n').map(key));
    return read(work, f).split('\n').filter((l) => key(l) && !before.has(key(l))).map((l) => `${f}: ${l.trim()}`);
  });
  const find = (re) => added.filter((l) => re.test(l));
  const hex = find(/#[0-9a-f]{3,8}\b(?![\w-])|rgba?\(|hsla?\(/i).filter((l) => !/^\S+: (\/\/|<!--|\*)/.test(l));
  add('convention', 'T1-colors-from-theme', page, hex.length === 0, hex.slice(0, 3).join('｜'));
  const imp = find(/!important/);
  add('convention', 'T2-no-important', page, imp.length === 0, imp.slice(0, 3).join('｜'));
  const deep = find(/:deep\(|::v-deep|>>>/);
  add('convention', 'T3-no-new-deep-override', page, deep.length === 0, deep.slice(0, 3).join('｜'));
}

const score = (layer) => { const c = checks.filter((x) => x.layer === layer); return +(c.filter((x) => x.pass).length / c.length).toFixed(3); };
const result = { pass: checks.filter((c) => c.layer === 'normative').every((c) => c.pass), score: { normative: score('normative'), convention: score('convention') }, checks };

if (pretty) {
  for (const c of checks) console.log(`${c.pass ? '✓' : '✗'} [${c.layer === 'normative' ? '規範' : '慣例'}] ${c.id.padEnd(28)} ${c.pass ? '' : c.detail}`);
  console.log(`\npass=${result.pass}  規範層=${result.score.normative}  慣例層=${result.score.convention}`);
} else {
  console.log(JSON.stringify(result));
}
