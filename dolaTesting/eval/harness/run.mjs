// 用法：node harness/run.mjs <caseId> <arm|arm1,arm2|all> [次數=case.json 的 reps] [--keep]
// 指定多個組別時交錯執行：每一回合每組各跑一次、組別順序隨機，避免時段差異（模型服務、額度狀態）只落在某一組。
// 每次：全新 work/ 與 config/ → 開容器 → 多輪執行（dola 發問就送 answers.md）→ 刪容器 → 主機上跑 check.js → result.json
// --keep：跑完不刪容器，可以 docker exec -it <名稱> bash 進去看現場
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import {
  EVAL_ROOT, RUNS_ROOT, prepareRun, startContainer, removeContainer, claudeVersion,
  execClaude, parseEvents, parseTranscript, sumResults, looksLikeQuestion, quotaSnapshot, rateLimitBlock,
} from './lib.mjs';

const fmt = (sec) => new Date(sec * 1000).toLocaleString('zh-TW', { hour12: false });

const args = process.argv.slice(2);
const keep = args.includes('--keep');
const [caseId, armArg, repsArg] = args.filter((a) => !a.startsWith('--'));
if (!caseId || !armArg) { console.error('用法：node harness/run.mjs <caseId> <arm|arm1,arm2|all> [次數] [--keep]'); process.exit(1); }
const arms = armArg === 'all' ? fs.readdirSync(path.join(EVAL_ROOT, 'arms')).sort() : armArg.split(',');

const caseDir = path.join(EVAL_ROOT, 'cases', caseId);
const spec = JSON.parse(fs.readFileSync(path.join(caseDir, 'case.json'), 'utf8'));
const task = fs.readFileSync(path.join(caseDir, 'task.md'), 'utf8').trim();
const answersFile = path.join(caseDir, 'answers.md');
const answers = fs.existsSync(answersFile) ? fs.readFileSync(answersFile, 'utf8').trim() : null;
const reps = Number(repsArg ?? spec.reps ?? 1);

const done = Object.fromEntries(arms.map((a) => [a, 0]));
for (let i = 0; i < reps; i++) {
  const order = [...arms].sort(() => Math.random() - 0.5);
  for (const arm of order) {
    if (await runOnce(arm) === 'blocked') {
      const left = arms.map((a) => [a, reps - done[a]]).filter(([, n]) => n > 0);
      console.error(`   已完成：${arms.map((a) => `${a} ${done[a]}/${reps}`).join('、')}，這次作廢不計。之後補跑：`);
      if (new Set(left.map(([, n]) => n)).size === 1) console.error(`   node harness/run.mjs ${caseId} ${left.map(([a]) => a).join(',')} ${left[0][1]}`);
      else for (const [a, n] of left) console.error(`   node harness/run.mjs ${caseId} ${a} ${n}`);
      process.exit(2);
    }
    done[arm]++;
  }
}

async function runOnce(arm) {
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const runDir = path.join(RUNS_ROOT, caseId, arm, stamp);
  const { work, config, armSpec } = prepareRun(path.join(caseDir, 'fixture'), arm, runDir);
  const transcriptPath = path.join(runDir, 'transcript.jsonl');
  const name = `dola-eval-${caseId}-${arm}-${stamp}`.toLowerCase().replace(/[^a-z0-9_.-]/g, '-');

  console.log(`▶ ${caseId} / ${arm} #${done[arm] + 1} → ${runDir}`);
  startContainer(name, { work, config });
  const cliVersion = claudeVersion(name);

  // 第 1 輪送題目；之後只要看起來在發問，就用同一個 session 送 answers.md
  const deadline = Date.now() + (spec.timeoutMin ?? 30) * 60_000;
  const turns = [];
  // answersUpfront：不會主動發問的組別（baseline）一開始就拿到 answers.md，兩組資訊量才相同（DESIGN.md「評分的公平性」原則 3）
  const upfront = !!(armSpec.answersUpfront && answers);
  let prompt = (armSpec.promptPrefix ?? '') + task + (upfront ? `\n\n${answers}` : '');
  let sessionId = null;
  let stderr = '';
  let replies = 0;
  let blocked = null;
  while (true) {
    const before = fs.existsSync(transcriptPath) ? fs.readFileSync(transcriptPath, 'utf8').split('\n').length : 0;
    const proc = await execClaude(name, {
      prompt, resume: sessionId, model: spec.model, maxTurns: spec.maxTurns ?? 60,
      timeoutMs: Math.max(deadline - Date.now(), 1), transcriptPath,
    });
    stderr += proc.stderr;
    const ev = parseEvents(fs.readFileSync(transcriptPath, 'utf8').split('\n').slice(Math.max(before - 1, 0)));
    const r = ev.results.at(-1);
    sessionId = r?.session_id ?? ev.inits.at(-1)?.session_id ?? sessionId;
    blocked = rateLimitBlock(ev);
    const asked = !blocked && !!r && !r.is_error && looksLikeQuestion(work);
    const quota = quotaSnapshot(ev.rateLimits.at(-1));
    turns.push({ exitCode: proc.code, timedOut: proc.timedOut, stopReason: r?.subtype, isError: !!r?.is_error, asked, quota });
    const q = quota ? Object.entries(quota).map(([k, v]) => `${k}=${Math.round((v.utilization ?? 0) * 100)}%`).join(' ') : '';
    console.log(`  輪 ${turns.length}：${blocked ? `被額度擋下（${blocked.window}）` : (r?.subtype ?? '無結果')}${asked ? '（發問）' : ''}  ${q}`);
    if (blocked || proc.timedOut || !r || !asked || !answers || replies >= (spec.maxUserReplies ?? 0)) break;
    prompt = answers;
    replies++;
  }
  fs.writeFileSync(path.join(runDir, 'stderr.txt'), stderr);
  if (keep && !blocked) console.log(`  容器保留：docker exec -it ${name} bash`);
  else removeContainer(name);

  // 被額度擋下：這次不算失敗，標記作廢並停止整批，等額度重置後再手動補跑
  if (blocked) {
    fs.writeFileSync(path.join(runDir, 'result.json'), JSON.stringify({ case: caseId, arm, run: stamp, discarded: true, rateLimited: blocked, turns }, null, 2));
    console.error(`\n✋ 額度用完（${blocked.window}），已暫停。${blocked.resetsAt ? `預計 ${fmt(blocked.resetsAt)} 重置。` : ''}`);
    return 'blocked';
  }

  // 評分在主機上做：check.js 不進容器，agent 看不到
  let check;
  try {
    check = JSON.parse(execFileSync('node', [path.join(caseDir, 'check.js'), work], { encoding: 'utf8' }));
  } catch (e) {
    check = { pass: false, error: String(e.stdout || e.message) };
  }

  const t = parseTranscript(transcriptPath);
  const last = t.results.at(-1) ?? {};
  const init = t.inits[0];
  const result = {
    case: caseId, arm, run: stamp, model: init?.model, cliVersion,
    pass: !!check.pass, score: check.score, checks: check.checks ?? [], checkError: check.error,
    answersUpfront: upfront, userReplies: replies, turns,
    timedOut: turns.some((x) => x.timedOut), isError: !!last.is_error, stopReason: last.subtype,
    ...sumResults(t.results),
    // 訂閱額度：開始與結束時各視窗的使用率，相減約等於這次用掉多少
    quota: { start: quotaSnapshot(t.rateLimits[0]), end: quotaSnapshot(t.rateLimits.at(-1)) },
    toolCalls: t.toolCalls, toolErrors: t.toolErrors, webCalls: t.webCalls,
    skillReads: t.skillReads, skillInvocations: t.skillInvocations,
    // 隔離稽核：有任何非預期的東西載入就標記，該次結果不採計
    isolation: {
      mcpServers: init?.mcp_servers ?? null,
      skills: init?.skills ?? null,
      plugins: (init?.plugins ?? []).map((p) => p.source),
    },
  };
  fs.writeFileSync(path.join(runDir, 'result.json'), JSON.stringify(result, null, 2));
  const used = (w) => { const s = result.quota.start?.[w]?.utilization, e = result.quota.end?.[w]?.utilization; return s != null && e != null ? `${w}+${Math.round((e - s) * 100)}%` : ''; };
  console.log(`  pass=${result.pass} 回答=${replies} 輪數=${result.numTurns} token(out)=${result.usage.output_tokens ?? '?'} 工具錯誤=${result.toolErrors} 額度 ${used('five_hour')} ${used('seven_day')}`);
}
