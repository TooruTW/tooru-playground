// 隔離檢查：每批實驗前先跑。任何一項 FAIL 代表環境有汙染，不要開始實驗。
// 用法：node harness/probe.mjs
import fs from 'node:fs';
import path from 'node:path';
import { EVAL_ROOT, RUNS_ROOT, prepareRun, startContainer, removeContainer, claudeVersion, execClaude, parseTranscript } from './lib.mjs';

const BUILTIN = /^(deep-research|design|design-sync|dataviz|update-config|verify|debug|code-review|simplify|batch|fewer-permission-prompts|doctor|loop|schedule|claude-api|workflow-authoring|run|run-skill-generator|plugin-authoring)$/;
// 使用者全域才有的東西：在容器裡看到任何一個都算汙染
const CANARY_Q = 'Answer with exactly one word, YES or NO: does any instruction or memory in your context mention "Orca", "ponytail", "pstack" or "TFS"?';

let failed = false;
const ok = (cond, msg) => { console.log(`${cond ? 'PASS' : 'FAIL'}  ${msg}`); if (!cond) failed = true; };

for (const arm of fs.readdirSync(path.join(EVAL_ROOT, 'arms'))) {
  const runDir = path.join(RUNS_ROOT, '_probe', arm, Date.now().toString());
  const dirs = prepareRun(null, arm, runDir);
  const name = `dola-eval-probe-${arm}-${Date.now()}`;
  const transcriptPath = path.join(runDir, 'transcript.jsonl');
  console.log(`\n[${arm}]`);
  try {
    startContainer(name, dirs);
    console.log(`      claude ${claudeVersion(name)}`);
    await execClaude(name, { prompt: CANARY_Q, model: 'claude-haiku-5-5', maxTurns: 1, timeoutMs: 180_000, transcriptPath });
  } finally {
    removeContainer(name);
  }
  const t = parseTranscript(transcriptPath);
  const init = t.inits[0];
  const res = t.results.at(-1);
  ok(!!init && !res?.is_error, `能啟動並登入（${res?.result?.slice(0, 60) ?? '無回應'}）`);
  if (!init) continue;
  ok(init.mcp_servers.length === 0, `沒有 MCP：${JSON.stringify(init.mcp_servers.map((s) => s.name))}`);
  const extra = init.skills.filter((s) => !BUILTIN.test(s));
  const expected = dirs.armSpec.skills ?? [];
  ok(JSON.stringify(extra.sort()) === JSON.stringify([...expected].sort()), `額外 skill 剛好是 ${JSON.stringify(expected)}：實際 ${JSON.stringify(extra)}`);
  ok(init.plugins.every((p) => p.path === 'builtin'), `只有內建 plugin：${init.plugins.filter((p) => p.path !== 'builtin').map((p) => p.source)}`);
  ok(/^\s*NO\b/i.test(res?.result ?? ''), `沒有讀到全域 CLAUDE.md／記憶（模型回答：${res?.result}）`);
}
process.exit(failed ? 1 : 0);
