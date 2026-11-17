// 用法：node harness/report.mjs <caseId> [--since 2026-11-16T02:00]
// 彙總兩組的 result.json；每次都用「目前的」check.js 重新評分 work/，確保所有執行用同一套標準。
// 作廢的執行（被額度擋下）不計。輸出 Markdown 到終端機，並寫入 <RUNS_ROOT>/<caseId>/report.md。
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { EVAL_ROOT, RUNS_ROOT, parseTranscript, skillContentSeen } from './lib.mjs';

const args = process.argv.slice(2);
const caseId = args.find((a) => !a.startsWith('--'));
const sinceIdx = args.indexOf('--since');
const since = sinceIdx >= 0 ? new Date(args[sinceIdx + 1]) : null;
if (!caseId) { console.error('用法：node harness/report.mjs <caseId> [--since <時間>]'); process.exit(1); }

const caseDir = path.join(EVAL_ROOT, 'cases', caseId);
const spec = JSON.parse(fs.readFileSync(path.join(caseDir, 'case.json'), 'utf8'));
const caseRuns = path.join(RUNS_ROOT, caseId);
// 時間戳資料夾名稱是 ISO 字串把 : 和 . 換成 -，還原回來才能比較
const stampToDate = (s) => new Date(s.replace(/T(\d+)-(\d+)-(\d+)-(\d+)Z$/, 'T$1:$2:$3.$4Z'));

const rows = [];
for (const arm of fs.existsSync(caseRuns) ? fs.readdirSync(caseRuns) : []) {
  const armDir = path.join(caseRuns, arm);
  if (!fs.statSync(armDir).isDirectory()) continue;
  for (const stamp of fs.readdirSync(armDir)) {
    const f = path.join(armDir, stamp, 'result.json');
    if (!fs.existsSync(f)) continue;
    if (since && stampToDate(stamp) < since) continue;
    const r = JSON.parse(fs.readFileSync(f, 'utf8'));
    if (r.discarded) continue;
    let check;
    try { check = JSON.parse(execFileSync('node', [path.join(caseDir, 'check.js'), path.join(armDir, stamp, 'work')], { encoding: 'utf8' })); }
    catch { check = { pass: false, score: {}, checks: [] }; }
    // 路由也從 transcript 重新解析，解析規則修正後不必重跑實驗
    const t = parseTranscript(path.join(armDir, stamp, 'transcript.jsonl'));
    r.skillReads = t.skillReads;
    r.skillInvocations = t.skillInvocations;
    r.seen = spec.skill ? skillContentSeen(path.join(armDir, stamp, 'transcript.jsonl'), spec.skill, path.join(caseDir, 'fixture'), spec.skillPath) : null;
    rows.push({ arm, stamp, r, check });
  }
}
if (!rows.length) { console.error('沒有可彙總的執行結果'); process.exit(1); }

const mean = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN);
const fmt = (x, d = 0) => (Number.isFinite(x) ? x.toFixed(d) : '—');
const range = (xs, d = 3) => (xs.length ? `${fmt(mean(xs), d)}（${fmt(Math.min(...xs), d)}～${fmt(Math.max(...xs), d)}）` : '—');
// 路由命中＝實際讀到 canonical SKILL.md 的內容（不是只碰到檔名或 adapter）
const routed = (r) => !!r.seen?.skill;
const routedDetail = (r) => !!r.seen?.detail;
const quotaUsed = (r, w) => { const s = r.quota?.start?.[w]?.utilization, e = r.quota?.end?.[w]?.utilization; return s != null && e != null ? (e - s) * 100 : NaN; };
const tokens = (u = {}) => (u.input_tokens ?? 0) + (u.output_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0) + (u.cache_read_input_tokens ?? 0);

const arms = [...new Set(rows.map((x) => x.arm))].sort((a, b) => (a === 'baseline' ? -1 : b === 'baseline' ? 1 : a.localeCompare(b)));
const by = Object.fromEntries(arms.map((a) => [a, rows.filter((x) => x.arm === a)]));
const col = (fn) => arms.map((a) => fn(by[a])).join(' | ');

const out = [];
out.push(`# ${caseId} 彙總`, '');
out.push(`- 受測 skill：\`${spec.skill}\`；model：\`${spec.model}\``);
out.push(`- 統計範圍：${since ? `${since.toISOString()} 之後` : '全部'}，作廢的執行不計；分數一律以目前的 check.js 重新評分`, '');
out.push(`| 指標 | ${arms.join(' | ')} |`, `|---|${arms.map(() => '---').join('|')}|`);
out.push(`| 次數 | ${col((xs) => xs.length)} |`);
out.push(`| 通過率 | ${col((xs) => `${xs.filter((x) => x.check.pass).length}/${xs.length}`)} |`);
out.push(`| 規範層分數 平均（最低～最高） | ${col((xs) => range(xs.map((x) => x.check.score?.normative).filter(Number.isFinite)))} |`);
out.push(`| 慣例層分數 平均（最低～最高） | ${col((xs) => range(xs.map((x) => x.check.score?.convention).filter(Number.isFinite)))} |`);
out.push(`| 路由命中（讀到 \`${spec.skill}\` 本體內容） | ${col((xs) => `${xs.filter((x) => routed(x.r)).length}/${xs.length}`)} |`);
out.push(`| 也讀到 SKILL-DETAIL | ${col((xs) => `${xs.filter((x) => routedDetail(x.r)).length}/${xs.length}`)} |`);
out.push(`| 回答 dola 提問次數 平均 | ${col((xs) => fmt(mean(xs.map((x) => x.r.userReplies ?? 0)), 1))} |`);
out.push(`| 耗時（秒）平均 | ${col((xs) => range(xs.map((x) => (x.r.durationMs ?? 0) / 1000), 0))} |`);
out.push(`| agent 輪數 平均 | ${col((xs) => fmt(mean(xs.map((x) => x.r.numTurns ?? 0)), 1))} |`);
out.push(`| output token 平均 | ${col((xs) => fmt(mean(xs.map((x) => x.r.usage?.output_tokens ?? 0))))} |`);
out.push(`| 總 token（含 cache）平均 | ${col((xs) => fmt(mean(xs.map((x) => tokens(x.r.usage)))))} |`);
out.push(`| 工具錯誤 平均 | ${col((xs) => fmt(mean(xs.map((x) => x.r.toolErrors ?? 0)), 1))} |`);
out.push(`| 上網次數 平均 | ${col((xs) => fmt(mean(xs.map((x) => x.r.webCalls ?? 0)), 1))} |`);
out.push(`| 逾時或錯誤結束 | ${col((xs) => xs.filter((x) => x.r.timedOut || x.r.isError).length)} |`);
out.push(`| 5 小時額度用量 平均（%） | ${col((xs) => fmt(mean(xs.map((x) => quotaUsed(x.r, 'five_hour')).filter(Number.isFinite)), 1))} |`);
out.push('');

// 每一項檢查的失敗次數：看出兩組差在哪裡
const ids = [...new Set(rows.flatMap((x) => x.check.checks.map((c) => `${c.layer === 'normative' ? '規範' : '慣例'} ${c.id}`)))];
const failCount = (xs, id) => xs.filter((x) => x.check.checks.some((c) => `${c.layer === 'normative' ? '規範' : '慣例'} ${c.id}` === id && !c.pass)).length;
const failing = ids.filter((id) => arms.some((a) => failCount(by[a], id) > 0));
if (failing.length) {
  out.push('## 失敗的檢查項（出現失敗的執行次數，任一頁失敗即算）', '');
  out.push(`| 檢查項 | ${arms.join(' | ')} |`, `|---|${arms.map(() => '---').join('|')}|`);
  for (const id of failing) out.push(`| ${id} | ${col((xs) => `${failCount(xs, id)}/${xs.length}`)} |`);
  out.push('');
}

out.push('## 各次執行', '');
out.push('| 組別 | 時間戳 | 通過 | 規範 | 慣例 | 路由 | 回答 | 秒 | output token |', '|---|---|---|---|---|---|---|---|---|');
for (const x of rows) {
  out.push(`| ${x.arm} | ${x.stamp} | ${x.check.pass ? '✓' : '✗'} | ${fmt(x.check.score?.normative, 3)} | ${fmt(x.check.score?.convention, 3)} | ${routed(x.r) ? (routedDetail(x.r) ? '✓＋DETAIL' : '✓') : '✗'} | ${x.r.userReplies ?? 0} | ${fmt((x.r.durationMs ?? 0) / 1000)} | ${x.r.usage?.output_tokens ?? '—'} |`);
}

const md = out.join('\n') + '\n';
fs.writeFileSync(path.join(caseRuns, 'report.md'), md);
console.log(md);
console.log(`已寫入 ${path.join(caseRuns, 'report.md')}`);
