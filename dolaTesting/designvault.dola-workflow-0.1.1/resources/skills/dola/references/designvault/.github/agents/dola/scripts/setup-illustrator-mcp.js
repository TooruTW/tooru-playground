#!/usr/bin/env node
/* 把 repo 內建的 illustrator-mcp 建置好，並註冊進本機各 AI host 的 MCP 設定 */

import { existsSync, readFileSync, mkdirSync } from 'fs';
import { homedir } from 'os';
import { join, dirname, resolve } from 'path';
import { fileURLToPath } from 'url';
import { execFileSync } from 'child_process';

import {
  acquireLock,
  releaseLock,
  atomicWriteFileSync,
  claudeDesktopConfigPath,
  codexConfigPath,
  upsertTomlTable,
  findTomlTableRange,
} from './setup-figma-console-mcp.js';

const SERVER_NAME = 'illustrator';
const CODEX_TABLE_NAME = `mcp_servers.${SERVER_NAME}`;
const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const SERVER_DIR = resolve(SCRIPT_DIR, '..', '..', '..', '..', 'tools', 'illustrator-mcp');
const ENTRY_POINT = join(SERVER_DIR, 'dist', 'index.js');

/* 僅 Windows：COM 自動化在其他平台不存在 */
function platformSupported(platform) {
  return platform === 'win32';
}

/* Node 在 Windows 也吃正斜線，統一用正斜線可完全避開 JSON/TOML 的反斜線跳脫問題 */
function portablePath(p) {
  return p.split('\\').join('/');
}

/* 同名條目已指向別處時回傳舊路徑，讓呼叫端提醒使用者；相同或無舊值回傳 null */
function describeRepoint(previousPath, nextPath) {
  if (typeof previousPath !== 'string' || previousPath === nextPath) return null;
  return previousPath;
}

function jsonEntryPath(entry) {
  const args = entry && entry.args;
  return Array.isArray(args) && typeof args[0] === 'string' ? args[0] : null;
}

/* 從 Codex config.toml 取出本 server 現有的進入點路徑 */
function codexEntryPath(text) {
  const lines = String(text).split('\n');
  const range = findTomlTableRange(lines, CODEX_TABLE_NAME);
  if (!range) return null;
  const match = lines
    .slice(range[0], range[1])
    .join('\n')
    .match(/^\s*args\s*=\s*\[\s*("(?:[^"\\]|\\.)*")/m);
  if (!match) return null;
  try {
    return JSON.parse(match[1]);
  } catch {
    return null;
  }
}

function warnRepoint(configPath, previousPath) {
  console.log(
    `⚠ ${configPath} 既有的 "${SERVER_NAME}" 條目原本指向：\n` +
      `    ${previousPath}\n` +
      `  已改指向本 repo 的副本。若你原本刻意使用另一份安裝，請自行改回。`
  );
}

/* 有 pnpm 用 pnpm（package.json 有 pnpm 專屬欄位），否則退回 npm */
function detectPackageManager() {
  for (const pm of ['pnpm', 'npm']) {
    try {
      execFileSync(pm, ['--version'], { stdio: 'pipe', shell: true });
      return pm;
    } catch {
      // 試下一個
    }
  }
  return null;
}

function build({ force }) {
  if (existsSync(ENTRY_POINT) && !force) {
    console.log(`✓ 已建置：${ENTRY_POINT}`);
    return;
  }
  const pm = detectPackageManager();
  if (!pm) {
    throw new Error('找不到 pnpm 或 npm，請先安裝 Node.js 後重跑。');
  }
  console.log(`使用 ${pm} 安裝相依套件…`);
  execFileSync(pm, ['install'], { cwd: SERVER_DIR, stdio: 'inherit', shell: true });
  console.log('建置中…');
  execFileSync(pm, ['run', 'build'], { cwd: SERVER_DIR, stdio: 'inherit', shell: true });
  if (!existsSync(ENTRY_POINT)) {
    throw new Error(`建置完成但找不到進入點：${ENTRY_POINT}`);
  }
  console.log(`✓ 建置完成：${ENTRY_POINT}`);
}

/* Claude Code / Claude Desktop 共用 JSON 結構，差別只在 Claude Code 的條目帶 type: 'stdio' */
async function writeJsonHost({ configPath, includeType }) {
  mkdirSync(dirname(configPath), { recursive: true });
  const lockPath = `${configPath}.lock`;
  await acquireLock(lockPath);
  try {
    const raw = existsSync(configPath) ? readFileSync(configPath, 'utf8').replace(/^\uFEFF/, '') : '';
    const config = raw ? JSON.parse(raw) : {};
    config.mcpServers = config.mcpServers || {};
    const nextPath = portablePath(ENTRY_POINT);
    const repointed = describeRepoint(jsonEntryPath(config.mcpServers[SERVER_NAME]), nextPath);
    if (repointed) warnRepoint(configPath, repointed);
    config.mcpServers[SERVER_NAME] = {
      command: 'node',
      args: [nextPath],
      ...(includeType ? { type: 'stdio' } : {}),
    };
    atomicWriteFileSync(configPath, JSON.stringify(config, null, 2) + '\n', 0o600);
    console.log(`✓ 已寫入 ${configPath}`);
  } finally {
    releaseLock(lockPath);
  }
}

async function writeCodexHost({ configPath }) {
  mkdirSync(dirname(configPath), { recursive: true });
  const lockPath = `${configPath}.lock`;
  await acquireLock(lockPath);
  try {
    const existing = existsSync(configPath) ? readFileSync(configPath, 'utf8') : '';
    const nextPath = portablePath(ENTRY_POINT);
    const repointed = describeRepoint(codexEntryPath(existing), nextPath);
    if (repointed) warnRepoint(configPath, repointed);
    const header = `[${CODEX_TABLE_NAME}]`;
    const block = [header, 'command = "node"', `args = [${JSON.stringify(nextPath)}]`].join('\n');
    atomicWriteFileSync(configPath, upsertTomlTable(existing, header, block), 0o600);
    console.log(`✓ 已寫入 ${configPath}`);
  } finally {
    releaseLock(lockPath);
  }
}

/* Claude Code 一律寫入；其餘 host 以設定目錄是否存在判定有沒有裝，避免在沒裝的機器上撒空資料夾 */
async function configureAllTargets() {
  const desktopPath = claudeDesktopConfigPath();
  const codexPath = codexConfigPath();

  const targets = [
    {
      label: 'Claude Code',
      configPath: join(process.env.CLAUDE_CONFIG_DIR || homedir(), '.claude.json'),
      write: (t) => writeJsonHost({ configPath: t.configPath, includeType: true }),
      detected: true,
    },
    {
      label: 'Claude Desktop',
      configPath: desktopPath,
      write: (t) => writeJsonHost({ configPath: t.configPath, includeType: false }),
      detected: existsSync(dirname(desktopPath)),
    },
    {
      label: 'Codex（CLI／App／VS Code 共用同一份 config.toml）',
      configPath: codexPath,
      write: (t) => writeCodexHost({ configPath: t.configPath }),
      detected: existsSync(dirname(codexPath)),
    },
  ];

  const configured = [];
  for (const target of targets.filter((t) => t.detected)) {
    await target.write(target);
    configured.push(target);
  }
  for (const target of targets.filter((t) => !t.detected)) {
    console.log(`– 略過 ${target.label}（未偵測到安裝：${dirname(target.configPath)} 不存在）`);
  }
  return configured;
}

async function main() {
  if (!platformSupported(process.platform)) {
    console.error(
      'illustrator-mcp 僅支援 Windows。\n' +
        '它透過 COM（Illustrator.Application.DoJavaScript）驅動 Illustrator，macOS／Linux 沒有對應機制。'
    );
    process.exit(1);
  }
  if (!existsSync(join(SERVER_DIR, 'package.json'))) {
    console.error(`找不到 illustrator-mcp 原始碼：${SERVER_DIR}`);
    process.exit(1);
  }

  build({ force: process.argv.includes('--rebuild') });
  const configured = await configureAllTargets();

  console.log('\n接下來要自己做的事：');
  console.log('  1. 確認本機已安裝 Adobe Illustrator（付費軟體，本腳本無法代裝；實測版本 2026／30.4.0）。');
  console.log('  2. 重啟剛才寫入設定的工具，讓它載入新的 MCP server：');
  for (const target of configured) {
    console.log(`     - ${target.label}`);
  }
  console.log('  3. 重啟後請 AI 呼叫 illustrator_status 確認連得上（launch=false 不會啟動 Illustrator）。');
}

const isMain = typeof process !== 'undefined' && process.argv[1] && process.argv[1].endsWith('setup-illustrator-mcp.js');

if (isMain) {
  main().catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
}

export {
  SERVER_NAME,
  SERVER_DIR,
  ENTRY_POINT,
  platformSupported,
  portablePath,
  describeRepoint,
  jsonEntryPath,
  codexEntryPath,
  detectPackageManager,
  writeJsonHost,
  writeCodexHost,
  configureAllTargets,
};
