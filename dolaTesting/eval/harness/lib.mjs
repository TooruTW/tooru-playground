// 共用：建立隔離的 Claude 子程序並解析 stream-json。
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const EVAL_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const SKILL_SRC = path.resolve(EVAL_ROOT, '../designvault.dola-workflow-0.1.1/resources/skills/dola');
// 執行區放在 repo 外，避免往上讀到 playground 的 git／CLAUDE.md，也避免兩組互相看見。
export const RUNS_ROOT = process.env.DOLA_EVAL_RUNS || path.resolve(EVAL_ROOT, '../../../../dola-eval-runs');

// 子程序只繼承一般系統變數；所有 CLAUDE*／ORCA*／ANTHROPIC* 都丟掉，避免繼承父 session 的 plugin、socket、設定目錄。
export function cleanEnv(configDir) {
  const token = process.env.DOLA_EVAL_OAUTH_TOKEN;
  if (!token) throw new Error('缺少 DOLA_EVAL_OAUTH_TOKEN（先跑 `claude setup-token`，見 README）');
  const env = {};
  for (const [k, v] of Object.entries(process.env)) {
    if (/^(CLAUDE|ORCA|ANTHROPIC|AI_AGENT|DOLA_EVAL|MCP_)/i.test(k)) continue;
    env[k] = v;
  }
  env.CLAUDE_CONFIG_DIR = configDir;
  env.CLAUDE_CODE_OAUTH_TOKEN = token;
  return env;
}

// 依組別建立全新的設定目錄：每次執行一份，記憶、session、快取都不會跨次累積。
export function buildConfig(arm, configDir) {
  const armDir = path.join(EVAL_ROOT, 'arms', arm);
  if (!fs.existsSync(armDir)) throw new Error(`未知組別 ${arm}`);
  fs.mkdirSync(configDir, { recursive: true });
  fs.copyFileSync(path.join(armDir, 'settings.json'), path.join(configDir, 'settings.json'));
  const arm_ = JSON.parse(fs.readFileSync(path.join(armDir, 'arm.json'), 'utf8'));
  for (const s of arm_.skills ?? []) {
    const src = s === 'dola' ? SKILL_SRC : path.join(SKILL_SRC, 'references/designvault/.agents/skills', s);
    fs.cpSync(src, path.join(configDir, 'skills', s), { recursive: true });
  }
  return arm_;
}

export function runClaude({ cwd, configDir, prompt, model, maxTurns, timeoutMs, transcriptPath, mcpConfig }) {
  const args = [
    '-p', prompt,
    '--output-format', 'stream-json', '--verbose',
    '--setting-sources', 'user',          // user = 我們的隔離設定目錄；不讀 fixture 裡的 project 設定
    '--strict-mcp-config', '--mcp-config', mcpConfig ?? '{"mcpServers":{}}',
    '--permission-mode', 'bypassPermissions',
    '--no-session-persistence',
    '--model', model,
    '--max-turns', String(maxTurns),
  ];
  return new Promise((resolve) => {
    const out = fs.createWriteStream(transcriptPath);
    const err = [];
    const started = Date.now();
    const child = spawn('claude', args, { cwd, env: cleanEnv(configDir), shell: process.platform === 'win32' });
    const timer = setTimeout(() => child.kill(), timeoutMs);
    child.stdout.pipe(out);
    child.stderr.on('data', (d) => err.push(d));
    child.on('close', (code) => {
      clearTimeout(timer);
      out.end(() => resolve({ code, wallMs: Date.now() - started, timedOut: Date.now() - started >= timeoutMs, stderr: Buffer.concat(err).toString() }));
    });
  });
}

// 從 transcript 抽出指標。工具錯誤、讀過哪些 SKILL.md 都由這裡判斷，不靠 agent 自述。
export function parseTranscript(file) {
  const m = { init: null, result: null, toolCalls: 0, toolErrors: 0, skillReads: [], skillInvocations: [] };
  if (!fs.existsSync(file)) return m;
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    if (!line.trim()) continue;
    let e; try { e = JSON.parse(line); } catch { continue; }
    if (e.type === 'system' && e.subtype === 'init') m.init = e;
    if (e.type === 'result') m.result = e;
    for (const c of e.message?.content ?? []) {
      if (c.type === 'tool_use') {
        m.toolCalls++;
        const p = c.input?.file_path ?? c.input?.path ?? '';
        if (/SKILL(-DETAIL)?\.md$/i.test(p)) m.skillReads.push(p.replace(/\\/g, '/').split('/skills/').pop());
        if (c.name === 'Skill') m.skillInvocations.push(c.input?.skill);
      }
      if (c.type === 'tool_result' && c.is_error) m.toolErrors++;
    }
  }
  return m;
}
