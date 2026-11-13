#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, realpathSync, mkdirSync, writeFileSync, renameSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const defaultRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
export function gitEnvironment() {
  const env = { ...process.env };
  for (const key of ['GIT_DIR', 'GIT_WORK_TREE', 'GIT_COMMON_DIR', 'GIT_INDEX_FILE', 'GIT_PREFIX', 'GIT_OBJECT_DIRECTORY', 'GIT_ALTERNATE_OBJECT_DIRECTORIES']) delete env[key];
  return env;
}
export function menu(root) {
  const found = new Map();
  const registry = path.join(root, 'e2e/_lib/registry.js');
  const nativeBlock = existsSync(registry) ? readFileSync(registry, 'utf8').match(/export const CODEX_NATIVE_SKILLS = new Set\(\[([\s\S]*?)\]\)/)?.[1] : '';
  const nativeNames = new Set([...String(nativeBlock || '').matchAll(/["']([^"']+)["']/g)].map(match => match[1]));
  function walk(dir, native = false) {
    if (!existsSync(dir)) return;
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (!entry.isDirectory() || entry.name.startsWith('_') || entry.name.startsWith('.') || entry.name === 'node_modules') continue;
      const folder = path.join(dir, entry.name);
      const source = path.join(folder, 'SKILL.md');
      if (!existsSync(source)) { if (!native) walk(folder); continue; }
      const text = readFileSync(source, 'utf8').replace(/^\uFEFF/, '');
      const fm = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
      if (!fm) continue;
      const name = fm[1].match(/^name:\s*(.+)$/m)?.[1].trim().replace(/^["']|["']$/g, '');
      const raw = fm[1].match(/^description:\s*(.*)$/m)?.[1].trim();
      const description = /^[|>][-+]?$/u.test(raw || '')
        ? (fm[1].match(/^description:.*\r?\n((?:[ \t]+[^\r\n]*(?:\r?\n|$))*)/m)?.[1] || '').trim().replace(/\s+/g, ' ')
        : (raw || '').replace(/^["']|["']$/g, '');
      if (!name || found.has(name)) continue;
      // Native adapters reference canonical skills; keep only their distinct native entries.
      if (native && !nativeNames.has(name) && /\.github\/skills\//.test(text)) continue;
      found.set(name, { name, description, source: path.relative(root, source).split(path.sep).join('/') });
    }
  }
  walk(path.join(root, '.github/skills'));
  walk(path.join(root, '.agents/skills'), true);
  return [...found.values()].sort((a, b) => a.name.localeCompare(b.name));
}
export function discover(root, stateDir) {
  root = realpathSync(root);
  const stateFile = path.join(stateDir, createHash('sha256').update(root).digest('hex').slice(0, 20) + '.json');
  const git = (...args) => execFileSync('git', ['-c', `safe.directory=${root.split(path.sep).join('/')}`, '-C', root, ...args], { encoding: 'utf8', env: gitEnvironment(), stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  let previous = null;
  let stateWarning;
  try { previous = JSON.parse(readFileSync(stateFile, 'utf8')).head; if (!/^[a-f0-9]{40,64}$/.test(previous || '')) throw Error('invalid head'); }
  catch (error) { if (error.code !== 'ENOENT') stateWarning = '已讀紀錄無效，改顯示近期更新'; previous = null; }
  let head;
  try { head = git('rev-parse', '--verify', 'HEAD'); }
  catch { return { root, stateFile, status: 'git-unavailable', changes: [] }; }
  let baselineValid = false;
  if (previous) { try { git('merge-base', '--is-ancestor', previous, head); baselineValid = true; } catch {} }
  const status = previous === head ? 'unchanged' : baselineValid ? 'updated' : previous ? 'baseline-reset' : 'first-run';
  const range = baselineValid ? [`${previous}..${head}`] : [head];
  const changes = status === 'unchanged' ? [] : git('log', ...range, '--max-count=101', '--format=%H%x09%as%x09%s', '--name-only').split(/\r?\n/).reduce((items, line) => {
    const match = line.match(/^([a-f0-9]{40,64})\t([^\t]+)\t(.*)$/);
    if (match) items.push({ commit: match[1], date: match[2], subject: match[3], paths: [] });
    else if (line && items.length) items.at(-1).paths.push(line);
    return items;
  }, []);
  const limit = baselineValid ? 100 : 8;
  return { root, stateFile, head, previous, status, stateWarning, truncated: changes.length > limit, changes: changes.slice(0, limit) };
}
export function markSeen(root, stateDir, expectedHead) {
  const data = discover(root, stateDir);
  if (!data.head || data.head !== expectedHead) throw Error('HEAD 已改變或 Git 不可用，未更新已讀紀錄');
  mkdirSync(stateDir, { recursive: true });
  const temp = data.stateFile + `.${process.pid}.tmp`;
  writeFileSync(temp, JSON.stringify({ head: data.head, seenAt: new Date().toISOString() }) + '\n', { mode: 0o600 });
  renameSync(temp, data.stateFile);
  return { status: 'marked-seen', head: data.head };
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const args = process.argv.slice(2);
    const value = (flag, fallback) => { const i = args.indexOf(flag); if (i < 0) return fallback; if (!args[i + 1] || args[i + 1].startsWith('--')) throw Error(`${flag} 缺少值`); return args[i + 1]; };
    const root = value('--root', defaultRoot);
    const stateDir = value('--state-dir', path.join(process.env.LOCALAPPDATA || process.env.XDG_STATE_HOME || path.join(homedir(), '.local/state'), 'designvault/dola'));
    const mode = args.filter(a => ['--menu', '--updates', '--startup', '--mark-seen'].includes(a));
    if (mode.length !== 1) throw Error('請選擇 --menu、--updates、--startup 或 --mark-seen');
    const result = mode[0] === '--mark-seen' ? markSeen(root, stateDir, value('--mark-seen')) : {
      ...(mode[0] !== '--updates' ? { skills: menu(root) } : {}),
      ...(mode[0] !== '--menu' ? { updates: discover(root, stateDir) } : {}),
    };
    console.log(JSON.stringify(result, null, 2));
  } catch (error) { console.error(`problem: ${error.message}\npossible_causes: 參數、Git 或本機資料目錄不可用\nnext_step: 檢查路徑與權限；仍可繼續原任務`); process.exitCode = 1; }
}
