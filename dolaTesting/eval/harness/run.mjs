// 用法：node harness/run.mjs <caseId> <arm> [次數=1]
// 每次：全新複製 fixture → git init → 全新設定目錄 → 執行 → check.js → result.json
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { EVAL_ROOT, RUNS_ROOT, buildConfig, runClaude, parseTranscript } from './lib.mjs';

const [caseId, arm, reps = '1'] = process.argv.slice(2);
if (!caseId || !arm) { console.error('用法：node harness/run.mjs <caseId> <arm> [次數]'); process.exit(1); }

const caseDir = path.join(EVAL_ROOT, 'cases', caseId);
const spec = JSON.parse(fs.readFileSync(path.join(caseDir, 'case.json'), 'utf8'));
const prompt = fs.readFileSync(path.join(caseDir, 'task.md'), 'utf8').trim();

for (let i = 0; i < Number(reps); i++) {
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const runDir = path.join(RUNS_ROOT, caseId, arm, stamp);
  const work = path.join(runDir, 'work');
  const configDir = path.join(runDir, 'config');

  fs.cpSync(path.join(caseDir, 'fixture'), work, { recursive: true });
  // fixture 先 commit 成基準點，事後用 git diff 就能看出 agent 改了什麼
  execFileSync('git', ['init', '-q'], { cwd: work });
  execFileSync('git', ['add', '-A'], { cwd: work });
  execFileSync('git', ['-c', 'user.name=eval', '-c', 'user.email=eval@local', 'commit', '-q', '--allow-empty', '-m', 'fixture'], { cwd: work });
  const armSpec = buildConfig(arm, configDir);

  // 有 dola 的組別可以在 prompt 前加觸發詞（arm.json 的 promptPrefix），讓兩組任務本體完全相同。
  const fullPrompt = (armSpec.promptPrefix ?? '') + prompt;
  console.log(`▶ ${caseId} / ${arm} #${i + 1} → ${runDir}`);
  const proc = await runClaude({
    cwd: work, configDir, prompt: fullPrompt,
    model: spec.model ?? 'sonnet', maxTurns: spec.maxTurns ?? 60,
    timeoutMs: (spec.timeoutMin ?? 30) * 60_000,
    transcriptPath: path.join(runDir, 'transcript.jsonl'),
  });
  fs.writeFileSync(path.join(runDir, 'stderr.txt'), proc.stderr);

  let check;
  try {
    check = JSON.parse(execFileSync('node', [path.join(caseDir, 'check.js'), work], { encoding: 'utf8' }));
  } catch (e) {
    check = { pass: false, error: String(e.stdout || e.message) };
  }

  const t = parseTranscript(path.join(runDir, 'transcript.jsonl'));
  const r = t.result ?? {};
  const result = {
    case: caseId, arm, run: stamp, model: t.init?.model,
    pass: !!check.pass, checks: check.checks ?? [], checkError: check.error,
    exitCode: proc.code, timedOut: proc.timedOut, isError: !!r.is_error, stopReason: r.subtype,
    durationMs: r.duration_ms ?? proc.wallMs, numTurns: r.num_turns, costUsd: r.total_cost_usd,
    usage: r.usage, toolCalls: t.toolCalls, toolErrors: t.toolErrors,
    skillReads: t.skillReads, skillInvocations: t.skillInvocations,
    // 隔離稽核：有任何非預期的東西載入就標記，該次結果不採計
    isolation: {
      mcpServers: t.init?.mcp_servers ?? null,
      skills: t.init?.skills ?? null,
      plugins: (t.init?.plugins ?? []).map((p) => p.source),
    },
  };
  fs.writeFileSync(path.join(runDir, 'result.json'), JSON.stringify(result, null, 2));
  console.log(`  pass=${result.pass} turns=${result.numTurns} cost=$${result.costUsd?.toFixed(3)} toolErrors=${result.toolErrors}`);
}
