// 隔離檢查：每批實驗前先跑。任何一項 FAIL 代表環境有汙染，不要開始實驗。
// 用法：node harness/probe.mjs
import fs from 'node:fs';
import path from 'node:path';
import { RUNS_ROOT, buildConfig, runClaude, parseTranscript } from './lib.mjs';

const BUILTIN = /^(deep-research|design|design-sync|dataviz|update-config|verify|debug|code-review|simplify|batch|fewer-permission-prompts|doctor|loop|schedule|claude-api|workflow-authoring|run|run-skill-generator|plugin-authoring)$/;
// 使用者全域才有的東西：在子程序裡看到任何一個都算汙染
const CANARY_Q = 'Answer with exactly one word, YES or NO: does any instruction or memory in your context mention "Orca", "ponytail", "pstack" or "TFS"?';

let failed = false;
const ok = (cond, msg) => { console.log(`${cond ? 'PASS' : 'FAIL'}  ${msg}`); if (!cond) failed = true; };

for (const arm of fs.readdirSync(path.resolve(import.meta.dirname, '../arms'))) {
  const runDir = path.join(RUNS_ROOT, '_probe', arm, Date.now().toString());
  const work = path.join(runDir, 'work');
  fs.mkdirSync(work, { recursive: true });
  const spec = buildConfig(arm, path.join(runDir, 'config'));
  await runClaude({
    cwd: work, configDir: path.join(runDir, 'config'), prompt: CANARY_Q,
    model: 'haiku', maxTurns: 1, timeoutMs: 120_000, transcriptPath: path.join(runDir, 'transcript.jsonl'),
  });
  const t = parseTranscript(path.join(runDir, 'transcript.jsonl'));
  console.log(`\n[${arm}]`);
  ok(!!t.init && !t.result?.is_error, `能啟動並登入（${t.result?.result?.slice(0, 60) ?? '無回應'}）`);
  if (!t.init) continue;
  ok(t.init.mcp_servers.length === 0, `沒有 MCP：${JSON.stringify(t.init.mcp_servers.map((s) => s.name))}`);
  const extra = t.init.skills.filter((s) => !BUILTIN.test(s));
  const expected = spec.skills ?? [];
  ok(JSON.stringify(extra.sort()) === JSON.stringify([...expected].sort()), `額外 skill 剛好是 ${JSON.stringify(expected)}：實際 ${JSON.stringify(extra)}`);
  ok(t.init.plugins.every((p) => p.path === 'builtin'), `只有內建 plugin：${t.init.plugins.filter((p) => p.path !== 'builtin').map((p) => p.source)}`);
  ok(/^\s*NO\b/i.test(t.result?.result ?? ''), `沒有讀到全域 CLAUDE.md／記憶（模型回答：${t.result?.result}）`);
}
process.exit(failed ? 1 : 0);
