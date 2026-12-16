// 用法：node harness/judge.mjs <caseId> [--since <時間>] [--pairs N] [--model <ID>] [--dry-run]
// --dry-run：只把評審會看到的 prompt 寫到 _judge/<時間戳>/，不呼叫模型
// 盲評：兩組成品去掉組別後，交給另一個模型兩兩比較（DESIGN.md「評分的公平性」原則 2）。
// - 兩組各自打亂後一對一配對；每對評兩次，第二次 A／B 對調。兩次一致才算勝，不一致算平手（抵銷位置偏好）。
// - 評審只看成品（相對 fixture 的 diff），不看 transcript；會洩漏組別的字樣先遮蔽。
// - 評審在容器內執行，不掛任何 skill。結果寫到 <RUNS_ROOT>/<caseId>/_judge/<時間戳>/。
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { EVAL_ROOT, RUNS_ROOT, startContainer, removeContainer, execClaude, parseEvents } from './lib.mjs';

const DEFAULT_JUDGE_MODEL = 'claude-opus-5-5';
const args = process.argv.slice(2);
const opt = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
const caseId = args.find((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1].startsWith('--')));
if (!caseId) { console.error('用法：node harness/judge.mjs <caseId> [--since <時間>] [--pairs N] [--model <ID>]'); process.exit(1); }
const since = opt('--since') ? new Date(opt('--since')) : null;

const caseDir = path.join(EVAL_ROOT, 'cases', caseId);
const spec = JSON.parse(fs.readFileSync(path.join(caseDir, 'case.json'), 'utf8'));
const judgeSpec = spec.judge ?? {};
const model = opt('--model') ?? judgeSpec.model ?? DEFAULT_JUDGE_MODEL;
const exclude = judgeSpec.exclude ?? [];
const read = (f) => fs.readFileSync(f, 'utf8').trim();
const rubricFile = path.join(caseDir, 'rubric.md');
if (!fs.existsSync(rubricFile)) { console.error(`缺少 ${rubricFile}`); process.exit(1); }
const task = read(path.join(caseDir, 'task.md'));
const answers = fs.existsSync(path.join(caseDir, 'answers.md')) ? read(path.join(caseDir, 'answers.md')) : '';
const rubric = read(rubricFile);
const fixtureDir = path.join(caseDir, 'fixture');

// ---- 收集執行（跟 report.mjs 同一套篩選）----
const caseRuns = path.join(RUNS_ROOT, caseId);
const stampToDate = (s) => new Date(s.replace(/T(\d+)-(\d+)-(\d+)-(\d+)Z$/, 'T$1:$2:$3.$4Z'));
const runsOf = (arm) => {
  const d = path.join(caseRuns, arm);
  if (!fs.existsSync(d)) return [];
  return fs.readdirSync(d).filter((stamp) => {
    const f = path.join(d, stamp, 'result.json');
    if (!fs.existsSync(f) || (since && stampToDate(stamp) < since)) return false;
    return !JSON.parse(fs.readFileSync(f, 'utf8')).discarded;
  }).map((stamp) => ({ arm, stamp, work: path.join(d, stamp, 'work') }));
};
const shuffle = (xs) => xs.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(([, x]) => x);
const base = shuffle(runsOf('baseline'));
const dola = shuffle(runsOf('dola'));
const n = Math.min(base.length, dola.length, Number(opt('--pairs') ?? Infinity));
if (!n) { console.error('兩組都要至少有一次可用的執行'); process.exit(1); }

// ---- 成品：相對 fixture 的 diff ----
const listFiles = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir, { recursive: true }) : [])
  .map((f) => f.split(path.sep).join('/'))
  .filter((f) => !f.startsWith('.git/') && f !== '.git' && !exclude.some((e) => f.startsWith(e)) && fs.statSync(path.join(dir, f)).isFile());
function diffOf(work) {
  const files = [...new Set([...listFiles(fixtureDir), ...listFiles(work)])].sort();
  const parts = [];
  for (const f of files) {
    const a = path.join(fixtureDir, f), b = path.join(work, f);
    try {
      execFileSync('git', ['-c', 'core.autocrlf=false', '-c', 'core.safecrlf=false', 'diff', '--no-index', '--ignore-cr-at-eol', '--',
        fs.existsSync(a) ? a : '/dev/null', fs.existsSync(b) ? b : '/dev/null'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    } catch (e) {
      // git diff --no-index 有差異時 exit 1，內容在 stdout
      if (e.status !== 1) throw e;
      // 標頭換成乾淨的相對路徑：原本是主機上的絕對路徑，會露出 runs/<組別>/ 的位置
      const body = e.stdout.split('\n').filter((l) => !/^(diff --git |index |new file|deleted file|--- |\+\+\+ )/.test(l)).join('\n');
      parts.push(`diff --git a/${f} b/${f}\n--- ${fs.existsSync(a) ? `a/${f}` : '/dev/null'}\n+++ ${fs.existsSync(b) ? `b/${f}` : '/dev/null'}\n${body}`);
    }
  }
  return parts.join('\n') || '（沒有任何修改）';
}
// 會洩漏組別的字樣；遮蔽次數記下來，太多就代表成品本身帶有組別特徵
const LEAK = /dola|designvault|SKILL(-DETAIL)?\.md|\.agents\/skills|\.github\/skills/gi;
const redact = (s) => { let count = 0; const text = s.replace(LEAK, () => { count++; return '[略]'; }); return { text, count }; };

const fixtureText = listFiles(fixtureDir).map((f) => `### ${f}\n\`\`\`\n${read(path.join(fixtureDir, f))}\n\`\`\``).join('\n\n');
const prompt = (A, B) => `你是資深的網站審查者。兩位不同的人收到同一個需求，各自修改了同一個專案。請比較兩份修改，判斷哪一份對提出需求的人比較好。

規則：
- 只看修改後的成品是否符合需求、品質好不好，不要因為改得多、註解多或寫得長就偏好某一份。
- 文字中的「[略]」是為了公平而遮蔽的字樣，忽略即可，不要據此推測修改者是誰。
- 兩份差不多時請判平手，不要硬選。

## 需求（使用者原話）

${task}
${answers ? `\n使用者的補充說明：\n\n${answers}\n` : ''}
## 評分重點

${rubric}

## 原始專案（修改前）

${fixtureText}

## 修改 A（相對原始專案的 diff）

\`\`\`diff
${A}
\`\`\`

## 修改 B（相對原始專案的 diff）

\`\`\`diff
${B}
\`\`\`

## 回答格式

先用條列說明理由，最後輸出一個 JSON 區塊（\`\`\`json 開頭），格式如下，criteria 依評分重點的順序各一筆：

\`\`\`json
{"criteria":[{"name":"評分重點名稱","winner":"A|B|tie","reason":"一句話"}],"winner":"A|B|tie","summary":"一句話總結"}
\`\`\`
`;

function parseVerdict(text) {
  const m = [...(text ?? '').matchAll(/```json\s*([\s\S]*?)```/g)].at(-1);
  if (!m) return null;
  try { const v = JSON.parse(m[1]); return ['A', 'B', 'tie'].includes(v.winner) ? v : null; } catch { return null; }
}

// ---- 執行 ----
const stamp = new Date().toISOString().replace(/[:.]/g, '-');
const outDir = path.join(caseRuns, '_judge', stamp);
const work = path.join(outDir, 'work'), config = path.join(outDir, 'config');
fs.mkdirSync(work, { recursive: true });
fs.mkdirSync(config, { recursive: true });
fs.writeFileSync(path.join(config, 'settings.json'), '{}');
const dryRun = args.includes('--dry-run');
if (dryRun) {
  for (let i = 0; i < n; i++) {
    const b = redact(diffOf(base[i].work)), d = redact(diffOf(dola[i].work));
    fs.writeFileSync(path.join(outDir, `pair${i + 1}-prompt.md`), prompt(b.text, d.text));
    console.log(`第 ${i + 1} 對：baseline ${base[i].stamp}（遮蔽 ${b.count}）／dola ${dola[i].stamp}（遮蔽 ${d.count}）`);
  }
  console.log(`prompt 已寫到 ${outDir}`);
  process.exit(0);
}
const name = `dola-eval-judge-${caseId}-${stamp}`.toLowerCase().replace(/[^a-z0-9_.-]/g, '-');
startContainer(name, { work, config });

const judgments = [];
try {
  for (let i = 0; i < n; i++) {
    const pair = { baseline: base[i], dola: dola[i] };
    const d = { baseline: redact(diffOf(pair.baseline.work)), dola: redact(diffOf(pair.dola.work)) };
    const verdicts = [];
    for (const [first, second] of [['baseline', 'dola'], ['dola', 'baseline']]) {
      const transcriptPath = path.join(outDir, `pair${i + 1}-${first}-first.jsonl`);
      const proc = await execClaude(name, {
        prompt: prompt(d[first].text, d[second].text), model, maxTurns: 3,
        timeoutMs: 10 * 60_000, transcriptPath,
      });
      const r = parseEvents(fs.readFileSync(transcriptPath, 'utf8').split('\n')).results.at(-1);
      const v = parseVerdict(r?.result);
      const toArm = (w) => (w === 'A' ? first : w === 'B' ? second : 'tie');
      verdicts.push(v
        ? { order: `${first}=A`, winner: toArm(v.winner), criteria: v.criteria?.map((c) => ({ ...c, winner: toArm(c.winner) })), summary: v.summary }
        : { order: `${first}=A`, error: proc.timedOut ? '逾時' : '無法解析評審輸出' });
      console.log(`  第 ${i + 1} 對（${first} 在 A）：${verdicts.at(-1).winner ?? verdicts.at(-1).error}`);
    }
    const [v1, v2] = verdicts;
    const final = v1.winner && v1.winner === v2.winner ? v1.winner : (v1.error || v2.error ? 'error' : 'tie');
    judgments.push({ baseline: pair.baseline.stamp, dola: pair.dola.stamp, redactions: { baseline: d.baseline.count, dola: d.dola.count }, verdicts, final });
  }
} finally {
  removeContainer(name);
}

// ---- 彙總 ----
const tally = (xs) => ({ dola: xs.filter((x) => x === 'dola').length, baseline: xs.filter((x) => x === 'baseline').length, tie: xs.filter((x) => x === 'tie').length, error: xs.filter((x) => x === 'error').length });
const overall = tally(judgments.map((j) => j.final));
const criteriaNames = [...new Set(judgments.flatMap((j) => j.verdicts.flatMap((v) => (v.criteria ?? []).map((c) => c.name))))];
// 每個評分重點也要兩次一致才算勝
const perCriterion = Object.fromEntries(criteriaNames.map((cn) => [cn, tally(judgments.map((j) => {
  const ws = j.verdicts.map((v) => v.criteria?.find((c) => c.name === cn)?.winner);
  return ws.some((w) => !w) ? 'error' : ws[0] === ws[1] ? ws[0] : 'tie';
}))]));
fs.writeFileSync(path.join(outDir, 'judgments.json'), JSON.stringify({ case: caseId, model, since, rubric, overall, perCriterion, judgments }, null, 2));

const md = [
  `# ${caseId} 盲評`, '',
  `- 評審 model：\`${model}\`；配對數：${n}（每對評兩次，A／B 對調，兩次一致才算勝）`,
  `- 統計範圍：${since ? `${since.toISOString()} 之後` : '全部'}`, '',
  '| | dola 勝 | baseline 勝 | 平手 | 錯誤 |', '|---|---|---|---|---|',
  `| **整體** | ${overall.dola} | ${overall.baseline} | ${overall.tie} | ${overall.error} |`,
  ...criteriaNames.map((cn) => `| ${cn} | ${perCriterion[cn].dola} | ${perCriterion[cn].baseline} | ${perCriterion[cn].tie} | ${perCriterion[cn].error} |`),
  '', '## 各對', '', '| baseline | dola | 遮蔽次數（b／d） | 第一次 | 第二次 | 結果 |', '|---|---|---|---|---|---|',
  ...judgments.map((j) => `| ${j.baseline} | ${j.dola} | ${j.redactions.baseline}／${j.redactions.dola} | ${j.verdicts[0].winner ?? j.verdicts[0].error} | ${j.verdicts[1].winner ?? j.verdicts[1].error} | ${j.final} |`),
  '', '## 評審總結', '',
  ...judgments.flatMap((j, i) => j.verdicts.map((v) => `- 第 ${i + 1} 對（${v.order}）：${v.summary ?? v.error}`)),
].join('\n') + '\n';
fs.writeFileSync(path.join(outDir, 'judge.md'), md);
fs.writeFileSync(path.join(caseRuns, 'judge.md'), md);
console.log(`\n${md}\n已寫入 ${path.join(caseRuns, 'judge.md')}`);
