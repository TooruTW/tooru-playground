#!/usr/bin/env node
// Automates FIGMA-CODEGRAPH.md 首次設定:
// - ensures OpenCLI is installed (used to drive a real Chrome tab when
//   walking a user through generating a Figma personal access token)
// - writes the figma-console MCP server entry into whichever of
//   Claude Code / Claude Desktop / Codex (CLI, App, VS Code — one shared
//   config.toml) are actually installed on this machine
// - runs figma-console-mcp once so it extracts the Desktop Bridge plugin
//
// Still manual, no CLI/API surface exists for these on Figma's side:
// - generating the Personal Access Token itself (Figma web → Settings →
//   Security → Personal access tokens → Generate new token)
// - importing the plugin in Figma Desktop and running it once per session

import { existsSync, readFileSync, writeFileSync, renameSync, unlinkSync, statSync, mkdirSync } from 'fs';
import { homedir } from 'os';
import { join, dirname } from 'path';
import { execSync, spawn } from 'child_process';
import { createServer } from 'net';

const OPENCLI_EXTENSION_URL =
  'https://chromewebstore.google.com/detail/opencli/ildkmabpimmkaediidaifkhjpohdnifk';

// The Figma Desktop Bridge plugin only scans this fixed range (hardcoded in
// the plugin's code.js) — figma-console-mcp's own port can move within it,
// but never outside it, or the plugin will never find the server.
const PLUGIN_SCAN_PORT_RANGE = [9223, 9232];

// 固定版本：@latest 會讓各機器版本漂移，上游一更新就可能全員同時壞掉。
// 升級只改這一處，再重跑本腳本即可。
const FIGMA_CONSOLE_MCP_VERSION = '1.40.9';
const FIGMA_CONSOLE_MCP_PACKAGE = 'figma-console-mcp';

const LOCK_RETRY_MS = 100;
const LOCK_TIMEOUT_MS = 15_000;
// Belt-and-suspenders against pid reuse: if the OS ever hands a dead owner's
// pid to some unrelated long-running process, isProcessAlive alone would say
// "alive" forever with no way out. A lock this old gets reclaimed regardless
// of what isProcessAlive says, so there's always an eventual exit.
const LOCK_MAX_AGE_MS = 5 * 60_000;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// ESRCH means no such pid — that owner is definitely dead. pid <= 0 covers a
// lock file left empty by a process that crashed between opening it (`wx`)
// and writing its pid — Number('') is 0, and kill(0, 0) targets the caller's
// own process group, which always "succeeds" and would otherwise wedge this
// forever. EPERM means the pid exists but we can't signal it (different
// user) — treat as alive, since "can't prove it's dead" must default to not
// reclaiming. Any other error: same conservative default.
function isProcessAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (err) {
    return err.code !== 'ESRCH';
  }
}

// ~/.claude.json is the user's whole global Claude Code config, shared with
// other MCP server entries unrelated to this script — worth a real mutex.
//
// Mutual exclusion on the happy path is enforced purely by the `wx` flag
// below, which the OS guarantees only one caller can ever win. Reclaiming a
// *dead* owner's lock is a separate, inherently best-effort step: regular
// files have no compare-and-swap primitive, so two callers who both judge
// the same lock reclaimable in the same instant can each unlink-then-recreate
// in sequence, and there's a narrow window where both believe they hold it.
// This is an accepted, low-consequence limitation, not an oversight — the
// config write itself is independently protected by atomicWriteFileSync's
// temp+rename, so the worst outcome of losing this specific race is one
// run's edit getting overwritten by the other's (a lost update), never a
// corrupted file. A gap-free fix needs an OS-level advisory lock (flock),
// which plain `fs` doesn't expose without a native dependency.
async function acquireLock(lockPath, { retryMs = LOCK_RETRY_MS, timeoutMs = LOCK_TIMEOUT_MS, maxAgeMs = LOCK_MAX_AGE_MS } = {}) {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    try {
      writeFileSync(lockPath, String(process.pid), { flag: 'wx' });
      return;
    } catch (err) {
      if (err.code !== 'EEXIST') throw err;
    }

    let mtimeMs, ownerPid;
    try {
      mtimeMs = statSync(lockPath).mtimeMs;
      ownerPid = Number(readFileSync(lockPath, 'utf8'));
    } catch {
      continue; // lock disappeared between the EEXIST and the read — just retry
    }

    if (!isProcessAlive(ownerPid) || Date.now() - mtimeMs > maxAgeMs) {
      try {
        unlinkSync(lockPath);
      } catch (err) {
        if (err.code !== 'ENOENT') throw err;
      }
      continue;
    }

    if (Date.now() > deadline) {
      throw new Error(`Timed out waiting for lock ${lockPath} (still held by pid ${ownerPid} after ${timeoutMs}ms)`);
    }
    await sleep(retryMs);
  }
}

function releaseLock(lockPath) {
  try {
    unlinkSync(lockPath);
  } catch {
    // already gone — fine, that's the goal
  }
}

// Rename is atomic on the same filesystem: the target either has the old
// content or the new content, never a partial write from a killed process.
// `mode` is passed to the temp file's own creation (not chmod'd afterwards)
// so the plaintext token it carries is never briefly world/group-readable
// under the process's default umask.
function atomicWriteFileSync(targetPath, contents, mode) {
  const tempPath = `${targetPath}.${process.pid}.${Date.now()}.tmp`;
  writeFileSync(tempPath, contents, { mode });
  renameSync(tempPath, targetPath);
}

function isPortFree(port) {
  return new Promise((resolve) => {
    const server = createServer();
    server.once('error', () => resolve(false));
    server.listen(port, '127.0.0.1', () => {
      server.close(() => resolve(true));
    });
  });
}

// `exclude` keeps two targets configured in the same run (e.g. Claude Code +
// Codex) from being handed the identical port — isPortFree only proves a
// port is free *at the instant of the check*, it releases the socket right
// back, so a second lookup with no exclusion would happily return the same
// "free" port twice even though both configs are meant to run at once.
async function findFreePortInPluginRange(exclude = []) {
  const [start, end] = PLUGIN_SCAN_PORT_RANGE;
  const excluded = new Set(exclude);
  for (let port = start; port <= end; port++) {
    if (excluded.has(port)) continue;
    if (await isPortFree(port)) return port;
  }
  return null;
}

// Best-effort only: "who's holding this port" is diagnostic sugar for the
// warning/error messages, never load-bearing. Any failure (lsof/netstat
// missing, unexpected output shape, no permission) just means we say less,
// not that setup breaks — so every failure mode here returns null instead
// of throwing.
function diagnosePort(port) {
  // A hung lsof/netstat (stale NFS mount, loaded box) would otherwise block
  // execSync forever — and this runs inside writeJsonMcpConfig/writeCodexConfig
  // while their file lock is held, so an unbounded hang here would wedge the
  // actual config write, not just the diagnostic. `timeout` makes execSync
  // kill the child and throw, which the catch below turns into "say less."
  const EXEC_OPTS = { stdio: 'pipe', timeout: 3000 };
  try {
    if (process.platform === 'win32') {
      const netstatOut = execSync('netstat -ano -p TCP', EXEC_OPTS).toString();
      const line = netstatOut.split('\n').find((l) => l.includes(`:${port} `) && /LISTENING/i.test(l));
      if (!line) return null;
      const pid = line.trim().split(/\s+/).pop();
      if (!pid || !/^\d+$/.test(pid)) return null;
      const taskOut = execSync(`tasklist /FI "PID eq ${pid}" /FO CSV /NH`, EXEC_OPTS).toString();
      const match = taskOut.match(/^"([^"]+)"/);
      return `${match ? match[1] : 'unknown'} (pid ${pid})`;
    }
    const lsofOut = execSync(`lsof -i :${port} -P -n`, EXEC_OPTS).toString();
    const dataLine = lsofOut.split('\n').filter(Boolean)[1]; // [0] is the header row
    if (!dataLine) return null;
    const [command, pid] = dataLine.trim().split(/\s+/);
    return `${command} (pid ${pid})`;
  } catch {
    return null;
  }
}

function portOccupiedMessage(freePort) {
  const occupant = diagnosePort(PLUGIN_SCAN_PORT_RANGE[0]);
  return `⚠ Port ${PLUGIN_SCAN_PORT_RANGE[0]} is occupied${occupant ? ` by ${occupant}` : ' by something else'} — using ${freePort} instead.`;
}

// npx 退路：全域安裝失敗（無網路、沒有寫入權限）時才走。
function npxLaunch() {
  return { command: 'npx', args: ['-y', `${FIGMA_CONSOLE_MCP_PACKAGE}@${FIGMA_CONSOLE_MCP_VERSION}`], viaNpx: true };
}

// 為什麼不直接寫 npx：npx 會在 MCP server 外多包一層 process，client 逾時或
// 結束時只終止外層，內層 server 變孤兒並一直佔著 9223 埠；冷啟動下載套件
// 也容易超過 client 的連線逾時。改成「全域安裝固定版本 + node 直跑入口檔」，
// 路徑由 `npm root -g` 在每台機器上算出，不寫死。
// 安裝失敗時退回 npx 並明講風險，不中止整個設定流程。
function resolveFigmaConsoleLaunch({ run = (cmd) => execSync(cmd, { stdio: 'pipe', timeout: 180_000 }).toString() } = {}) {
  try {
    const globalRoot = run('npm root -g').trim();
    const pkgDir = join(globalRoot, FIGMA_CONSOLE_MCP_PACKAGE);
    const entry = join(pkgDir, 'dist', 'local.js');
    const installedVersion = () => {
      try {
        return JSON.parse(readFileSync(join(pkgDir, 'package.json'), 'utf8')).version;
      } catch {
        return null;
      }
    };
    if (!existsSync(entry) || installedVersion() !== FIGMA_CONSOLE_MCP_VERSION) {
      console.log(`Installing ${FIGMA_CONSOLE_MCP_PACKAGE}@${FIGMA_CONSOLE_MCP_VERSION} globally…`);
      run(`npm install -g ${FIGMA_CONSOLE_MCP_PACKAGE}@${FIGMA_CONSOLE_MCP_VERSION}`);
    }
    if (!existsSync(entry)) throw new Error(`安裝後找不到入口檔 ${entry}`);
    return { command: 'node', args: [entry], viaNpx: false };
  } catch (err) {
    console.log(
      `⚠ 全域安裝 ${FIGMA_CONSOLE_MCP_PACKAGE} 失敗（${err.message.split('\n')[0]}），退回 npx。\n` +
        '  風險：冷啟動可能超過 MCP 連線逾時，且 client 結束時可能留下孤兒程序佔用 9223 埠；修好 npm 權限／網路後重跑本腳本即可改回。'
    );
    return npxLaunch();
  }
}

function ensureOpenCli() {
  try {
    execSync('opencli doctor', { stdio: 'pipe' });
    console.log('✓ OpenCLI installed and browser bridge connected');
    return;
  } catch {
    // fall through — either not installed, or installed but bridge not connected
  }
  try {
    execSync('opencli --version', { stdio: 'pipe' });
    console.log('OpenCLI is installed but no Chrome browser bridge is connected yet.');
  } catch {
    console.log('Installing OpenCLI globally (npm install -g @jackwener/opencli)…');
    execSync('npm install -g @jackwener/opencli', { stdio: 'inherit' });
    console.log('✓ OpenCLI installed.');
  }
  console.log(`  → Install the "OpenCLI" Chrome extension: ${OPENCLI_EXTENSION_URL}`);
  console.log('  → Enable it in chrome://extensions in the Chrome profile logged into Figma.');
  console.log('  → Re-run `opencli doctor` to confirm it connects.');
}

// Shared by every JSON-config host (Claude Code, Claude Desktop). Isolated
// from port-finding/console.log so the read-modify-write + lock +
// atomic-write + chmod path can be unit tested without npx or real ports.
//
// `includeType` exists because Claude Code's ~/.claude.json entries carry an
// explicit `type: 'stdio'`, but Claude Desktop's claude_desktop_config.json
// schema documents no such field — omit it there rather than assume an
// unknown key is silently tolerated.
async function writeJsonMcpConfig({ configPath, token, freePort, includeType, launch = npxLaunch() }) {
  // Must exist before the lock file can even be created (the lock is a
  // sibling of configPath) — not just before the config write itself.
  mkdirSync(dirname(configPath), { recursive: true });
  const lockPath = `${configPath}.lock`;
  await acquireLock(lockPath);
  try {
    // A leading BOM (common from some editors/tools that touch this file)
    // makes JSON.parse throw on otherwise-valid JSON — strip it defensively
    // rather than hard-abort setup over an invisible character.
    const raw = existsSync(configPath) ? readFileSync(configPath, 'utf8').replace(/^\uFEFF/, '') : '';
    const config = raw ? JSON.parse(raw) : {};
    config.mcpServers = config.mcpServers || {};
    // Figma's own setup docs (for both Claude and Codex) register their
    // official MCP server under this exact key. Warn instead of auto-delete:
    // this key match is a heuristic (any server the user happens to have
    // named "figma" would also match) and deleting it destroys their config
    // with no backup — telling them to check it themselves is the safe
    // version of "avoid two Figma servers confusing tool selection."
    if (config.mcpServers.figma) {
      console.log(
        `⚠ 偵測到既有的 "figma" MCP 條目（可能是官方 Figma MCP，也可能是你自己配置的同名 server）：${configPath}\n` +
          '  為避免跟 figma-console 同時存在造成工具選擇混淆，建議確認後手動移除；本腳本不會自動刪除既有設定。'
      );
    }
    const env = { FIGMA_ACCESS_TOKEN: token };
    if (freePort !== PLUGIN_SCAN_PORT_RANGE[0]) {
      // 9223 is occupied by something else (e.g. ask-bridge's chrome-devtools-mcp
      // Chrome, which hardcodes 9223 with no override). Steer figma-console-mcp
      // to a different free port in the plugin's scan range instead of fighting
      // over 9223 — both tools can then run at the same time.
      env.FIGMA_WS_PORT = String(freePort);
      console.log(portOccupiedMessage(freePort));
    }
    config.mcpServers['figma-console'] = {
      command: launch.command,
      args: launch.args,
      env,
      ...(includeType ? { type: 'stdio' } : {}),
    };
    // 0o600: the config now carries a plaintext Figma token — owner-only on
    // POSIX. On Windows this mode is a no-op (fs only honors the read-only
    // bit there); protection on that platform comes from the user profile
    // directory's default ACL instead, not from this call.
    atomicWriteFileSync(configPath, JSON.stringify(config, null, 2) + '\n', 0o600);
    console.log(`✓ figma-console MCP server written to ${configPath}`);
  } finally {
    releaseLock(lockPath);
  }
}

// Kept as its own name (rather than inlining a writeJsonMcpConfig call at
// every old call site) so the existing unit tests importing `writeMcpConfig`
// keep working unchanged.
function writeMcpConfig({ claudeConfigPath, token, freePort, launch }) {
  return writeJsonMcpConfig({ configPath: claudeConfigPath, token, freePort, includeType: true, launch });
}

// TOML basic strings can't contain a literal newline/tab/CR — a token
// pasted with trailing whitespace (very common: copy from a web page) would
// otherwise land as a literal control character and produce unparseable
// TOML. Escaping them (rather than only trimming the token) protects
// against any embedded control character, not just leading/trailing ones.
function tomlString(value) {
  return `"${String(value)
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\r/g, '\\r')
    .replace(/\n/g, '\\n')
    .replace(/\t/g, '\\t')}"`;
}

const CODEX_FIGMA_TABLE_HEADER = '[mcp_servers.figma-console]';
const OFFICIAL_FIGMA_TABLE_NAME = 'mcp_servers.figma';

function buildCodexFigmaBlock(token, freePort, launch = npxLaunch()) {
  const envPairs = [`FIGMA_ACCESS_TOKEN = ${tomlString(token)}`];
  if (freePort !== PLUGIN_SCAN_PORT_RANGE[0]) {
    envPairs.push(`FIGMA_WS_PORT = ${tomlString(String(freePort))}`);
  }
  return [
    CODEX_FIGMA_TABLE_HEADER,
    `command = ${tomlString(launch.command)}`,
    `args = [${launch.args.map(tomlString).join(', ')}]`,
    `env = { ${envPairs.join(', ')} }`,
  ].join('\n');
}

// Recognizes `[name]` / `[[name]]` with whitespace inside the brackets and
// a trailing `# comment`, both legal TOML. Returns the dotted table path,
// or null for anything else — including a header that uses a quoted key
// segment (`[mcp_servers."figma"]`), which this intentionally does not
// resolve to a dotted path: doing that correctly needs real TOML key
// parsing (unquoting, escapes), and misreading a quoted header 是 "silently
// treat something in the file that already displays as ["fig-mA-tricked"]
// wrongly." Undetected is safer than mis-detected here, since every use
// of this is "should we still be scanning as part of THIS table" — a
// header we fail to recognize just isn't treated as a boundary, matching
// the old (safe-in-that-one-direction) behavior for these inputs.
const TOML_TABLE_HEADER_RE = /^\[\[?\s*([^[\]#'"]+?)\s*\]\]?\s*(#.*)?$/;
function parseTomlTableHeader(line) {
  const m = TOML_TABLE_HEADER_RE.exec(line.trim());
  return m ? m[1].trim() : null;
}

function isSameOrNestedTable(name, targetName) {
  return name === targetName || name.startsWith(`${targetName}.`);
}

// A `[...]`-shaped line can legitimately appear *inside* a """multi-line
// string""" value (prose, examples, anything) — adversarial review
// reproduced exactly this corrupting a table-boundary scan. This computes,
// for each line, whether it starts already inside an unterminated triple-
// quoted string, so the header/boundary scan below can skip those lines
// instead of mistaking string content for a table header. Not a full TOML
// tokenizer (doesn't handle `\"""` escapes inside basic multi-line
// strings), but it closes the concrete corruption case that was found.
function computeMultilineStringMask(lines) {
  const mask = new Array(lines.length).fill(false);
  let inBlock = false;
  for (let i = 0; i < lines.length; i++) {
    mask[i] = inBlock;
    const delimiters = (lines[i].match(/"""|'''/g) || []).length;
    if (delimiters % 2 === 1) inBlock = !inBlock;
  }
  return mask;
}

// Finds [start, end) covering a table header and everything nested under
// it (sub-tables like `[mcp_servers.figma.env]`, which TOML treats as part
// of the same logical entry — stopping at the first `[...]` regardless of
// nesting was the bug adversarial review reproduced: it left a fragment of
// the table behind, which TOML then re-materializes as that same table
// with pieces missing). Returns null if `targetName` has no table header
// in `lines`.
function findTomlTableRange(lines, targetName) {
  const inString = computeMultilineStringMask(lines);
  let start = -1;
  for (let i = 0; i < lines.length; i++) {
    if (inString[i]) continue;
    if (parseTomlTableHeader(lines[i]) === targetName) {
      start = i;
      break;
    }
  }
  if (start === -1) return null;
  let end = lines.length;
  for (let i = start + 1; i < lines.length; i++) {
    if (inString[i]) continue;
    const name = parseTomlTableHeader(lines[i]);
    if (name !== null && !isSameOrNestedTable(name, targetName)) {
      end = i;
      break;
    }
  }
  return [start, end];
}

// Codex's config.toml is a general-purpose file shared with unrelated
// settings and (potentially) other [mcp_servers.*] tables — this can't just
// overwrite the file the way the JSON writers replace one nested object.
// Text-surgery instead of a real TOML parser because the figma-console
// block itself only ever needs single-line scalars/inline-tables (see
// buildCodexFigmaBlock) — but *scanning* still has to be TOML-aware about
// content it didn't write (sub-tables, multi-line strings), which is what
// findTomlTableRange above handles.
function upsertTomlTable(text, header, block) {
  if (!text) return `${block}\n`;
  const lines = text.split('\n');
  const targetName = parseTomlTableHeader(header);
  const range = findTomlTableRange(lines, targetName);
  if (!range) {
    const withTrailingNewline = text.endsWith('\n') ? text : `${text}\n`;
    return `${withTrailingNewline}\n${block}\n`;
  }
  const [start, end] = range;
  return [...lines.slice(0, start), ...block.split('\n'), ...lines.slice(end)].join('\n');
}

async function writeCodexConfig({ configPath, token, freePort, launch = npxLaunch() }) {
  // Must exist before the lock file can even be created (the lock is a
  // sibling of configPath) — not just before the config write itself.
  mkdirSync(dirname(configPath), { recursive: true });
  const lockPath = `${configPath}.lock`;
  await acquireLock(lockPath);
  try {
    const existing = existsSync(configPath) ? readFileSync(configPath, 'utf8') : '';
    // Warn instead of auto-remove: the same "figma" name match is a
    // heuristic (could be the user's own unrelated server), and text-surgery
    // deleting a table we didn't write is exactly what corrupted config.toml
    // in adversarial review — a false positive there is silent data loss,
    // not just a missed nicety. A printed heads-up is the safe version of
    // "avoid two Figma servers confusing tool selection."
    if (findTomlTableRange(existing.split('\n'), OFFICIAL_FIGMA_TABLE_NAME)) {
      console.log(
        `⚠ 偵測到既有的 [${OFFICIAL_FIGMA_TABLE_NAME}] table（可能是官方 Figma MCP，也可能是你自己配置的同名 server）：${configPath}\n` +
          '  為避免跟 figma-console 同時存在造成工具選擇混淆，建議確認後手動移除；本腳本不會自動刪除既有設定。'
      );
    }
    const updated = upsertTomlTable(existing, CODEX_FIGMA_TABLE_HEADER, buildCodexFigmaBlock(token, freePort, launch));
    if (freePort !== PLUGIN_SCAN_PORT_RANGE[0]) {
      console.log(portOccupiedMessage(freePort));
    }
    // 0o600: the config now carries a plaintext Figma token — owner-only on
    // POSIX. On Windows this mode is a no-op (fs only honors the read-only
    // bit there); protection on that platform comes from the user profile
    // directory's default ACL instead, not from this call.
    atomicWriteFileSync(configPath, updated, 0o600);
    console.log(`✓ figma-console MCP server written to ${configPath}`);
  } finally {
    releaseLock(lockPath);
  }
}

// claude_desktop_config.json lives in a different, OS-specific place per
// https://modelcontextprotocol.io/docs/develop/connect-local-servers — it is
// not the same file as Claude Code's ~/.claude.json even on the same machine.
function claudeDesktopConfigPath() {
  if (process.platform === 'darwin') {
    return join(homedir(), 'Library', 'Application Support', 'Claude', 'claude_desktop_config.json');
  }
  if (process.platform === 'win32') {
    return join(process.env.APPDATA || join(homedir(), 'AppData', 'Roaming'), 'Claude', 'claude_desktop_config.json');
  }
  return join(homedir(), '.config', 'Claude', 'claude_desktop_config.json');
}

// Codex CLI, the Codex desktop app, and the Codex VS Code extension all read
// the same ~/.codex/config.toml (or $CODEX_HOME/config.toml) — one write
// covers every Codex surface, unlike Claude where Code and Desktop diverge.
function codexConfigPath() {
  return join(process.env.CODEX_HOME || join(homedir(), '.codex'), 'config.toml');
}

// Only Claude Code is written to unconditionally, matching the pre-existing
// behaviour this script always had. Claude Desktop and Codex are opt-in by
// detection: their parent directory only exists once that app has actually
// been installed/run at least once, so writing there unconditionally would
// scatter empty config folders onto machines that never had the app.
async function configureAllTargets(token, launch = npxLaunch()) {
  const desktopConfigPath = claudeDesktopConfigPath();
  const codexPath = codexConfigPath();

  const targets = [
    {
      label: 'Claude Code',
      configPath: join(process.env.CLAUDE_CONFIG_DIR || homedir(), '.claude.json'),
      write: (args) => writeJsonMcpConfig({ ...args, includeType: true }),
      detected: true,
    },
    {
      label: 'Claude Desktop',
      configPath: desktopConfigPath,
      write: (args) => writeJsonMcpConfig({ ...args, includeType: false }),
      detected: existsSync(dirname(desktopConfigPath)),
    },
    {
      label: 'Codex（CLI／App／VS Code 共用同一份 config.toml）',
      configPath: codexPath,
      write: writeCodexConfig,
      detected: existsSync(dirname(codexPath)),
    },
  ];

  const toConfigure = targets.filter((t) => t.detected);
  const skipped = targets.filter((t) => !t.detected);

  const usedPorts = [];
  for (const target of toConfigure) {
    const freePort = await findFreePortInPluginRange(usedPorts);
    if (freePort === null) {
      const [start, end] = PLUGIN_SCAN_PORT_RANGE;
      // Not looping diagnosePort() over all 10 ports here: this path is
      // already "give up and throw," so 10 more execSync calls (up to 20 on
      // Windows) only delay the error the user is about to see anyway.
      // Pointing them at the one command that answers it themselves is
      // strictly more information for less cost.
      const hint =
        process.platform === 'win32'
          ? `Get-NetTCPConnection -LocalPort (${start}..${end}) -State Listen`
          : `lsof -i :${start}-${end} -P -n`;
      throw new Error(
        `Every port in ${start}-${end} is occupied — ` +
          'the Figma plugin has no free port left to scan into. Free one up (e.g. `ask-bridge close` ' +
          `if that tool is installed) and re-run this script.\nCheck who's holding them: ${hint}`
      );
    }
    usedPorts.push(freePort);
    await target.write({ configPath: target.configPath, token, freePort, launch });
  }
  for (const target of skipped) {
    console.log(`– 略過 ${target.label}（未偵測到安裝：${dirname(target.configPath)} 不存在）`);
  }

  return { configured: toConfigure, skipped };
}

function extractPlugin(token, launch = npxLaunch()) {
  return new Promise((resolve, reject) => {
    const pluginManifest = join(homedir(), '.figma-console-mcp', 'plugin', 'manifest.json');
    if (existsSync(pluginManifest)) {
      console.log(`✓ Plugin files already present at ${dirname(pluginManifest)}`);
      resolve();
      return;
    }

    console.log('Running figma-console-mcp once to extract the Desktop Bridge plugin…');
    // Windows 上 PATH 的 `npx` 其實是 `npx.cmd`，spawn() 不開 shell 不會套用
    // PATHEXT 而丟 ENOENT，所以 npx 退路要 shell:true。shell 模式不會跳脫
    // 參數，但這裡的 args 全是常數；node 絕對路徑則直接 spawn，不經 shell。
    const child = spawn(launch.command, launch.args, {
      env: { ...process.env, FIGMA_ACCESS_TOKEN: token },
      shell: launch.viaNpx && process.platform === 'win32',
    });

    const timer = setTimeout(() => {
      child.kill();
      reject(new Error('Timed out waiting for the plugin files to appear.'));
    }, 30000);

    // Without this, a spawn failure (e.g. npx genuinely missing) fires no
    // 'data' event ever, so the promise just hangs until the 30s timer —
    // the caller sees a generic timeout instead of the real cause.
    child.on('error', (err) => {
      clearTimeout(timer);
      reject(err);
    });

    // manifest.json appearing doesn't prove the rest of the plugin bundle
    // has finished writing — killing the child the instant we see it risks
    // a half-extracted plugin directory, which existsSync(pluginManifest)
    // at the top of this function would then treat as "done" forever on
    // every future run. A short grace period after the first sighting lets
    // whatever else figma-console-mcp writes in the same burst land before
    // the process is killed; it's a heuristic (not a real completion
    // signal), proportionate to this being best-effort tooling extraction,
    // not the config-write path (which already has real atomicity via
    // atomicWriteFileSync).
    let settleTimer = null;
    const checkPluginExtracted = () => {
      if (settleTimer || !existsSync(pluginManifest)) return;
      settleTimer = setTimeout(() => {
        clearTimeout(timer);
        child.kill();
        console.log(`✓ Plugin files extracted to ${dirname(pluginManifest)}`);
        resolve();
      }, 1000);
    };

    child.stdout.on('data', checkPluginExtracted);
    child.stderr.on('data', checkPluginExtracted);
  });
}

async function main() {
  // Also accept FIGMA_ACCESS_TOKEN as an env var: a token passed as an argv
  // arg lands in shell history (bash/zsh history file, PSReadLine's saved
  // history on Windows) and is visible to other processes via `ps`/process
  // listing for as long as this process runs — accepting an env var doesn't
  // eliminate that (an inline `VAR=x cmd` still hits most shells' default
  // history), but it's the lower-exposure option for anyone scripting this
  // rather than typing it interactively once.
  // .trim(): a token pasted from a web page commonly carries trailing
  // whitespace/newline, which would otherwise land as a literal control
  // character in the written config (invalid TOML on the Codex side).
  const token = (process.argv[2] || process.env.FIGMA_ACCESS_TOKEN || '').trim();
  if (!token) {
    console.log('\nNo Figma token given — stopping here.');
    console.log('Usage: node setup-figma-console-mcp.js <FIGMA_PERSONAL_ACCESS_TOKEN>');
    console.log('       (or set FIGMA_ACCESS_TOKEN as an env var instead of passing it as an argument)');
    console.log('Get one: Figma web → Settings → Security → Personal access tokens → Generate new token');
    process.exit(1);
  }
  if (!token.startsWith('figd_')) {
    console.error('This does not look like a Figma personal access token (expected it to start with "figd_").');
    process.exit(1);
  }

  // Checked after the token, not before: with no token this call exits
  // above without touching anything else, so there's no reason to have
  // already installed OpenCLI as a side effect of a run that's about to
  // fail anyway.
  ensureOpenCli();

  const launch = resolveFigmaConsoleLaunch();
  const { configured } = await configureAllTargets(token, launch);
  await extractPlugin(token, launch);

  console.log('\nRemaining manual steps (Figma Desktop has no CLI for these):');
  console.log('  1. Restart whichever of these you just configured so it loads the new figma-console MCP server:');
  for (const target of configured) {
    console.log(`     - ${target.label}`);
  }
  console.log('  2. In Figma Desktop app: Plugins → Development → Import plugin from manifest…');
  console.log('     → select ~/.figma-console-mcp/plugin/manifest.json (once per machine, regardless of which AI tool you use)');
  console.log('  3. Run the imported plugin once per Figma session until its panel shows "Connected".');
}

const isMain = typeof process !== 'undefined' && process.argv[1] && process.argv[1].endsWith('setup-figma-console-mcp.js');

if (isMain) {
  main().catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
}

export {
  acquireLock,
  releaseLock,
  isProcessAlive,
  atomicWriteFileSync,
  writeMcpConfig,
  writeJsonMcpConfig,
  upsertTomlTable,
  findTomlTableRange,
  writeCodexConfig,
  claudeDesktopConfigPath,
  codexConfigPath,
  configureAllTargets,
  findFreePortInPluginRange,
  diagnosePort,
  resolveFigmaConsoleLaunch,
  npxLaunch,
  buildCodexFigmaBlock,
  FIGMA_CONSOLE_MCP_VERSION,
};
