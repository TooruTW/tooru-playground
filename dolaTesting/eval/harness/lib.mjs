// 共用：建立每次執行的資料夾、開容器、在容器內執行 claude、解析 stream-json。
// 隔離由 Docker 負責：容器只看得到掛進去的 /work 與 /config，環境變數只有明確帶入的那幾個。
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseEnv } from 'node:util';

export const EVAL_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// 實驗用 token：優先讀 eval/.env（已被 .gitignore 忽略），變數名 DOLA_EVAL_OAUTH_TOKEN 或 CLAUDE_CODE_OAUTH_TOKEN 都可以；
// 沒有 .env 才用環境變數 DOLA_EVAL_OAUTH_TOKEN。
// 刻意不讀 process.env.CLAUDE_CODE_OAUTH_TOKEN：那可能是父 session 的日常 token，不是實驗用的。
function evalToken() {
  const file = path.join(EVAL_ROOT, '.env');
  const env = fs.existsSync(file) ? parseEnv(fs.readFileSync(file, 'utf8')) : {};
  return env.DOLA_EVAL_OAUTH_TOKEN || env.CLAUDE_CODE_OAUTH_TOKEN || process.env.DOLA_EVAL_OAUTH_TOKEN;
}
export const SKILL_SRC = path.resolve(EVAL_ROOT, '../designvault.dola-workflow-0.1.1/resources/skills/dola');
// 執行區放在 repo 外（testing/dola-eval-runs），結果不進 git
export const RUNS_ROOT = process.env.DOLA_EVAL_RUNS || path.resolve(EVAL_ROOT, '../../../dola-eval-runs');
// 版本跟 docker/Dockerfile 裡的 claude CLI 版本一致；建置：docker build -t dola-eval:2.1.325 docker
export const IMAGE = process.env.DOLA_EVAL_IMAGE || 'dola-eval:2.1.325';

const docker = (args, opts = {}) => execFileSync('docker', args, { encoding: 'utf8', ...opts }).trim();

// 每次執行：全新複製 fixture 並 commit 成基準點，再依組別建全新設定目錄
export function prepareRun(fixtureDir, arm, runDir) {
  const work = path.join(runDir, 'work');
  const config = path.join(runDir, 'config');
  if (fixtureDir) fs.cpSync(fixtureDir, work, { recursive: true });
  else fs.mkdirSync(work, { recursive: true });
  const git = (...a) => execFileSync('git', ['-c', 'core.autocrlf=false', ...a], { cwd: work });
  git('init', '-q');
  git('add', '-A');
  git('-c', 'user.name=eval', '-c', 'user.email=eval@local', 'commit', '-q', '--allow-empty', '-m', 'fixture');

  const armDir = path.join(EVAL_ROOT, 'arms', arm);
  if (!fs.existsSync(armDir)) throw new Error(`未知組別 ${arm}`);
  fs.mkdirSync(config, { recursive: true });
  fs.copyFileSync(path.join(armDir, 'settings.json'), path.join(config, 'settings.json'));
  const armSpec = JSON.parse(fs.readFileSync(path.join(armDir, 'arm.json'), 'utf8'));
  for (const s of armSpec.skills ?? []) {
    const src = s === 'dola' ? SKILL_SRC : path.join(SKILL_SRC, 'references/designvault/.agents/skills', s);
    fs.cpSync(src, path.join(config, 'skills', s), { recursive: true });
  }
  return { work, config, armSpec };
}

// 開一個待命的容器；之後每一輪用 docker exec 進去跑。token 只寫變數名，值由本程序的環境變數帶入。
export function startContainer(name, { work, config }) {
  const token = evalToken();
  if (!token) throw new Error('缺少實驗用 token：放在 eval/.env 或環境變數 DOLA_EVAL_OAUTH_TOKEN（見 README）');
  docker([
    'run', '-d', '--name', name,
    '--mount', `type=bind,source=${work},target=/work`,
    '--mount', `type=bind,source=${config},target=/config`,
    '-e', 'CLAUDE_CODE_OAUTH_TOKEN',
    '--memory', '4g', '--cpus', '2', '--pids-limit', '512',
    '--cap-drop', 'ALL', '--security-opt', 'no-new-privileges',
    IMAGE, 'sleep', 'infinity',
  ], { env: { ...process.env, CLAUDE_CODE_OAUTH_TOKEN: token } });
  return name;
}

export function removeContainer(name) {
  try { docker(['rm', '-f', name], { stdio: 'ignore' }); } catch { /* 已經不在了 */ }
}

export const claudeVersion = (name) => docker(['exec', name, 'claude', '--version']);

// 在容器內跑一輪 claude。prompt 走 stdin，避開 Windows 參數引號問題；輸出附加到同一份 transcript。
// 逾時直接砍容器：exec 的子程序砍掉後，容器內的 claude 還會繼續跑。
export function execClaude(name, { prompt, resume, model, maxTurns, timeoutMs, transcriptPath }) {
  const args = [
    'exec', '-i', '-w', '/work', name, 'claude', '-p',
    '--output-format', 'stream-json', '--verbose',
    '--setting-sources', 'user',          // user = /config；不讀 /work 裡的 project 設定
    '--strict-mcp-config', '--mcp-config', '{"mcpServers":{}}',
    '--permission-mode', 'bypassPermissions',
    '--model', model,
    '--max-turns', String(maxTurns),
    ...(resume ? ['--resume', resume] : []),
  ];
  return new Promise((resolve) => {
    const out = fs.createWriteStream(transcriptPath, { flags: 'a' });
    const err = [];
    const started = Date.now();
    let timedOut = false;
    const child = spawn('docker', args);
    const timer = setTimeout(() => { timedOut = true; removeContainer(name); }, timeoutMs);
    child.stdout.pipe(out);
    child.stderr.on('data', (d) => err.push(d));
    child.stdin.end(prompt);
    child.on('close', (code) => {
      clearTimeout(timer);
      out.end(() => resolve({ code, wallMs: Date.now() - started, timedOut, stderr: Buffer.concat(err).toString() }));
    });
  });
}

// 解析單一輪（或整份）transcript。多輪時每輪各有一個 init 與 result。
export function parseEvents(lines) {
  const m = { inits: [], results: [], rateLimits: [], toolCalls: 0, toolErrors: 0, webCalls: 0, skillReads: [], skillInvocations: [] };
  for (const line of lines) {
    if (!line.trim()) continue;
    let e; try { e = JSON.parse(line); } catch { continue; }
    if (e.type === 'system' && e.subtype === 'init') m.inits.push(e);
    if (e.type === 'result') m.results.push(e);
    if (e.type === 'rate_limit_event' && e.rate_limit_info) m.rateLimits.push(e.rate_limit_info);
    for (const c of e.message?.content ?? []) {
      if (c.type === 'tool_use') {
        m.toolCalls++;
        if (c.name === 'WebFetch' || c.name === 'WebSearch') m.webCalls++;
        // 讀 skill 的方式不只 Read：agent 常用 Bash（cat $V/a11y-landmarks/SKILL.md）或 Grep。
        // 所以掃整個工具輸入，抓所有「<skill 名稱>/SKILL.md」或「SKILL-DETAIL.md」（2026-11-16 實測 Read 以外的讀法被漏算）
        const input = JSON.stringify(c.input ?? {}).replace(/\\\\/g, '/');
        for (const [, name, detail] of input.matchAll(/([\w-]+)\/SKILL(-DETAIL)?\.md/gi)) m.skillReads.push(`${name}/SKILL${detail ?? ''}.md`);
        if (c.name === 'Skill') m.skillInvocations.push(c.input?.skill);
      }
      if (c.type === 'tool_result' && c.is_error) m.toolErrors++;
    }
  }
  return m;
}

// 路由的可靠判斷：看 agent 實際「讀到的內容」，不看指令裡出現的檔名。
// 檔名判斷有兩種誤差：用 Bash cat 讀會漏算；只讀到 .agents 底下的轉址 adapter（沒有任何規則）會多算。
// 做法：取 canonical 檔（.github/skills/<skill>/SKILL.md 或 SKILL-DETAIL.md）中 adapter 沒有的句子當指紋，
// 只要任何 tool_result 出現至少 3 句，就算真的讀到。
// 指紋只取說明文字：含 < > { } ; 或 =" 的程式碼行與屬性行（HTML、CSS 範本）會跟 agent 讀自己網頁時看到的內容撞在一起，排除；
// fixtureDir 裡本來就有的句子也排除。
// skillPath：canonical 本體不在 .github/skills/<skill>/ 時（例如 primevue-lookup-primevue 在 primevue/lookup-primevue/），由 case.json 的 skillPath 指定。
export function skillContentSeen(transcriptFile, skill, fixtureDir, skillPath = skill) {
  const vault = path.join(SKILL_SRC, 'references/designvault');
  const adapter = fs.readFileSync(path.join(vault, '.agents/skills', skill, 'SKILL.md'), 'utf8');
  const fixtureText = fixtureDir && fs.existsSync(fixtureDir)
    ? fs.readdirSync(fixtureDir, { recursive: true }).map((f) => path.join(fixtureDir, f)).filter((f) => fs.statSync(f).isFile()).map((f) => fs.readFileSync(f, 'utf8')).join('\n')
    : '';
  const fingerprint = (file) => {
    const p = path.join(vault, '.github/skills', skillPath, file);
    if (!fs.existsSync(p)) return [];
    return [...new Set(fs.readFileSync(p, 'utf8').split('\n').map((l) => l.trim())
      .filter((l) => l.length >= 15 && !/[<>{};]|="/.test(l) && !adapter.includes(l) && !fixtureText.includes(l)))];
  };
  const seen = fs.existsSync(transcriptFile) ? fs.readFileSync(transcriptFile, 'utf8').split('\n').filter(Boolean).flatMap((line) => {
    let e; try { e = JSON.parse(line); } catch { return []; }
    return (e.message?.content ?? []).filter((c) => c.type === 'tool_result')
      .map((c) => (typeof c.content === 'string' ? c.content : (c.content ?? []).map((x) => x.text ?? '').join('\n')));
  }).join('\n') : '';
  const hit = (lines) => lines.length > 0 && lines.filter((l) => seen.includes(l)).length >= Math.min(3, lines.length);
  return { skill: hit(fingerprint('SKILL.md')), detail: hit(fingerprint('SKILL-DETAIL.md')) };
}

export const parseTranscript = (file) =>
  parseEvents(fs.existsSync(file) ? fs.readFileSync(file, 'utf8').split('\n') : []);

// 多輪加總：token、耗時、輪數、成本都算進該組的真實成本
export function sumResults(results) {
  const usage = {};
  for (const r of results) for (const [k, v] of Object.entries(r.usage ?? {})) if (typeof v === 'number') usage[k] = (usage[k] ?? 0) + v;
  const sum = (k) => results.reduce((a, r) => a + (r[k] ?? 0), 0);
  return { durationMs: sum('duration_ms'), numTurns: sum('num_turns'), costUsd: sum('total_cost_usd'), usage };
}

// 訂閱額度快照：各視窗（five_hour、seven_day）的使用率與重置時間
export function quotaSnapshot(info) {
  if (!info) return null;
  const w = info.unifiedWindows ?? { [info.rateLimitType]: info };
  return Object.fromEntries(Object.entries(w).map(([k, v]) => [k, { utilization: v.utilization, resetsAt: v.resetsAt, status: v.status }]));
}

// 被額度擋下：任何視窗狀態不是 allowed／allowed_warning，或結果訊息提到用量上限。
// 回傳要等到的時間（epoch 秒）與是哪個視窗；沒被擋就回 null。
export function rateLimitBlock(ev) {
  const ok = (s) => !s || s === 'allowed' || s === 'allowed_warning';
  for (const info of [...ev.rateLimits].reverse()) {
    for (const [win, v] of Object.entries(info.unifiedWindows ?? { [info.rateLimitType]: info })) {
      if (!ok(v.status)) return { window: win, resetsAt: v.resetsAt ?? info.resetsAt };
    }
  }
  const r = ev.results.at(-1);
  if (r?.is_error && /usage limit|rate limit|limit reached/i.test(r.result ?? '')) {
    const last = ev.rateLimits.at(-1);
    return { window: last?.rateLimitType ?? 'unknown', resetsAt: last?.resetsAt ?? null };
  }
  return null;
}

// 發問偵測（規則版）：這一輪正常結束，但 work/ 仍跟基準點完全相同（還沒動手），就當作在等使用者回覆。
// 不看問號：dola 常用「可以直接回覆 1、1、1」這種沒有問號的句子收尾（2026-11-16 實測漏判）。
// 題目都要求改檔案，正常結束卻沒改任何檔案，送出 answers.md 也是真實使用者會做的事；兩組套用同一條規則。
export function looksLikeQuestion(work) {
  return execFileSync('git', ['status', '--porcelain'], { cwd: work, encoding: 'utf8' }).trim() === '';
}
