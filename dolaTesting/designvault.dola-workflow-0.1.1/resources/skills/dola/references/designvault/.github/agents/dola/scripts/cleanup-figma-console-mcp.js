#!/usr/bin/env node
// 清理 figma-console-mcp 的殘留 instance。
//
// 背景：figma 桌面版的 plugin 只掃描固定的 9223-9232（寫死，不可改），多個
// terminal session 各自跑一次 setup 就會在這個範圍內各佔一個 port。session
// 結束後若 figma-console-mcp 的 node process 沒有被一併清掉（例如 session
// 被砍掉而不是正常結束），就會留下孤兒 instance 佔住 port，擠壓後續 session
// 連不上 plugin——這正是 openspec/changes/figma-console-connection-policy 的
// 問題二。
//
// 判定孤兒的方法是 process 血緣關係，不是存活時間：figma-console-mcp 的
// node process 是 `npm exec` 的子行程，`npm exec` 又是原始啟動它的 session
// （Claude Code／Codex）的子行程；往上兩層取得 owner pid，owner 已不存在
// 才視為孤兒。POSIX 上孤兒會被 reparent 到 PID 1（launchd／init 恆存活），
// owner pid 為 1 直接視為孤兒。
//
// 預設唯讀（只印出掃描結果），帶 --kill 才對判定為孤兒的 instance
// （及其 npm exec parent）送 SIGTERM。任何血緣查詢失敗、逾時、權限不足
// 一律保守視為「非孤兒」，不列入可清理清單——查不到主人不等於沒有主人。

import { execSync } from 'child_process';
import { isProcessAlive } from './setup-figma-console-mcp.js';

// 外掛程式碼寫死只掃描這個範圍，figma-console-mcp 的 FIGMA_WS_PORT 也只會
// 落在這個範圍內（見 setup-figma-console-mcp.js 的同名常數）。
const PLUGIN_SCAN_PORT_RANGE = [9223, 9232];

// 所有外部指令都加逾時：孤兒判定跑在使用者互動路徑上，卡住的 lsof/ps/wmic
// 不該讓整支腳本掛住不動。逾時或任何失敗都走「保守視為非孤兒」，不是拋錯
// 中止整次掃描。
const EXEC_OPTS = { stdio: 'pipe', timeout: 3000 };

/**
 * 判斷完整指令列是不是 figma-console-mcp。只認完整指令列（含 npx/npm 參數
 * 或完整可執行檔路徑），不是單純 process name——`lsof` 的 command 欄位常被
 * 截斷成 `node`，那種輸入必須不命中，否則會把同機器上任何 node process
 * 都誤判為 figma-console-mcp。
 */
function looksLikeFigmaConsoleMcp(commandLine) {
  return typeof commandLine === 'string' && commandLine.includes('figma-console-mcp');
}

/**
 * 判斷 owner pid 是否已經消失（孤兒判定的核心規則）。
 *
 * 這是純函式：ownerPid 必須是「已經確定查詢結果」的值——null/undefined
 * 代表血緣鏈往上查時，那一層 process 確實已經不存在（例如 npm exec 已死，
 * ps snapshot 裡找不到它），不是代表「查詢指令本身失敗」。指令本身失敗
 * （逾時、權限不足、指令不存在）由呼叫端在呼叫本函式之前攔截，直接判定
 * 非孤兒，不會走到這裡。
 *
 * POSIX 上被 reparent 到 PID 1 的 process 恆屬於孤兒（launchd／init 不會消
 * 失，所以「owner 存活」這個判準在這裡失效，必須用固定 pid 特判）。
 * Windows 沒有這種固定 reparent 行為，owner 不存在時直接靠 isProcessAlive
 * 回答。
 */
function isOwnerGone(ownerPid, platform = process.platform) {
  if (ownerPid === null || ownerPid === undefined) return true;
  if (platform !== 'win32' && ownerPid === 1) return true;
  return !isProcessAlive(ownerPid);
}

/** 解析 `lsof -i :9223-9232 -sTCP:LISTEN -P -n` 的輸出，取出 {pid, port}。 */
function parseLsofListeners(rawText) {
  const lines = rawText.split('\n').filter((l) => l.trim().length > 0);
  const dataLines = lines.slice(1); // 第一行是表頭（COMMAND PID USER ...）
  const result = [];
  for (const line of dataLines) {
    const parts = line.trim().split(/\s+/);
    const pid = Number(parts[1]);
    if (!Number.isInteger(pid)) continue; // 表頭沒被正確跳過，或格式跟預期不同——寧可少列，不猜
    // NAME 欄位格式如 "*:9224 (LISTEN)"／"127.0.0.1:9224 (LISTEN)"，STATE 有
    // 沒有括號、NODE 欄位有沒有出現都因 lsof 版本而異，直接對整行找
    // ":<port>" 比照固定欄位順序更穩，找不到就回傳 null（不猜）。
    const portMatch = /:(\d+)(?:\s|$)/.exec(line);
    result.push({ pid, port: portMatch ? Number(portMatch[1]) : null });
  }
  return result;
}

function listPosixListeners() {
  const [start, end] = PLUGIN_SCAN_PORT_RANGE;
  try {
    const raw = execSync(`lsof -i :${start}-${end} -sTCP:LISTEN -P -n`, EXEC_OPTS).toString();
    return parseLsofListeners(raw);
  } catch {
    // lsof 找不到任何符合的 process 時會以非 0 結束碼結束（不是真的錯誤），
    // 逾時／指令不存在也會落到這裡——兩者都當作「這次掃不到東西」，不是
    // 整支腳本要中止的理由。
    return [];
  }
}

/** 解析 `ps -axo pid=,ppid=,command=` 的輸出成 pid -> {ppid, command} 的表。 */
function parsePosixProcessTable(rawText) {
  const map = new Map();
  for (const line of rawText.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const m = /^(\d+)\s+(\d+)\s+(.*)$/.exec(trimmed);
    if (!m) continue;
    map.set(Number(m[1]), { ppid: Number(m[2]), command: m[3] });
  }
  return map;
}

function listPosixProcessTable() {
  try {
    const raw = execSync('ps -axo pid=,ppid=,command=', EXEC_OPTS).toString();
    return parsePosixProcessTable(raw);
  } catch {
    return null; // 查不到就整體查詢失敗，呼叫端要保守處理，不是回傳空表
  }
}

/**
 * 往上兩層取得 owner pid：targetPid 的 parent 是 npm exec，npm exec 的
 * parent 才是原始啟動者。任一層在 process table 裡查不到都代表該層已經
 * 消失（不是指令失敗——ps 本身已經成功跑完，只是那個 pid 不在快照裡），
 * 回傳的值仍可信賴地交給 isOwnerGone 判斷。
 *
 * npm exec 這一層如果已經被 reparent 成 PID 1（代表 npm exec 本身已經死
 * 了，node process 被 init 收養），就不需要再往上一層——PID 1 沒有「原始
 * 啟動者」可查，直接視為 owner 就是 1，交給 isOwnerGone 的 PID 1 特判。
 */
function resolveOwnerPidPosix(targetPid, processTable) {
  const target = processTable.get(targetPid);
  if (!target) return null; // targetPid 自己已經不在快照裡（極端競態），視為 owner 已消失
  const npmExecPid = target.ppid;
  if (npmExecPid === 1) return 1;
  const npmExec = processTable.get(npmExecPid);
  if (!npmExec) return null; // npm exec 已經消失
  return npmExec.ppid;
}

/**
 * 掃描結果單位：一筆 figma-console-mcp instance 的判定結果。
 * `queryFailed` 代表血緣查詢本身失敗（逾時／權限不足／指令缺失），與
 * `isOrphan: false` 語意不同（後者是「查得到，owner 還活著」）——兩者都不
 * 會被清理，但 report 要能分辨兩種原因。
 */
function scanPosix() {
  const listeners = listPosixListeners();
  if (listeners.length === 0) return [];

  const processTable = listPosixProcessTable();
  const uniquePids = [...new Set(listeners.map((l) => l.pid))];

  const results = [];
  for (const pid of uniquePids) {
    const ports = listeners.filter((l) => l.pid === pid).map((l) => l.port);
    const entry = processTable ? processTable.get(pid) : undefined;

    if (!processTable || !entry) {
      // ps 這次整體失敗，或這個 pid 剛好在 lsof／ps 兩次快照之間消失：兩者
      // 都是「查不到」，不是「查到了不是 figma-console-mcp」，保守跳過。
      results.push({ pid, ports, queryFailed: true });
      continue;
    }
    if (!looksLikeFigmaConsoleMcp(entry.command)) continue; // 不相關的服務（例如 chrome-devtools-mcp 佔 9223），直接濾除，連查血緣都不必

    const npmExecPid = entry.ppid;
    const ownerPid = resolveOwnerPidPosix(pid, processTable);
    const isOrphan = isOwnerGone(ownerPid);
    results.push({ pid, ports, npmExecPid, ownerPid, isOrphan, queryFailed: false, command: entry.command });
  }
  return results;
}

/** Windows：netstat 找監聽中的 pid，wmic 查完整指令列與 ParentProcessId。 */
function listWindowsListeners() {
  const [start, end] = PLUGIN_SCAN_PORT_RANGE;
  try {
    const out = execSync('netstat -ano -p TCP', EXEC_OPTS).toString();
    const pids = new Set();
    for (const line of out.split('\n')) {
      if (!/LISTENING/i.test(line)) continue;
      const portMatch = /:(\d+)\s+\S+\s+LISTENING/i.exec(line);
      if (!portMatch) continue;
      const port = Number(portMatch[1]);
      if (port < start || port > end) continue;
      const parts = line.trim().split(/\s+/);
      const pid = Number(parts[parts.length - 1]);
      if (Number.isInteger(pid)) pids.add(pid);
    }
    return [...pids];
  } catch {
    return [];
  }
}

function queryWindowsProcess(pid) {
  try {
    const out = execSync(
      `wmic process where "ProcessId=${pid}" get CommandLine,ParentProcessId /format:list`,
      EXEC_OPTS
    ).toString();
    const cmdMatch = /CommandLine=(.*)/.exec(out);
    const ppidMatch = /ParentProcessId=(\d+)/.exec(out);
    if (!ppidMatch) return null; // 查不到（pid 已消失）
    return { command: cmdMatch ? cmdMatch[1].trim() : '', ppid: Number(ppidMatch[1]) };
  } catch {
    return null;
  }
}

function resolveOwnerPidWindows(npmExecPid) {
  const npmExec = queryWindowsProcess(npmExecPid);
  if (!npmExec) return null;
  return npmExec.ppid;
}

function scanWindows() {
  const pids = listWindowsListeners();
  const results = [];
  for (const pid of pids) {
    const entry = queryWindowsProcess(pid);
    if (!entry) {
      results.push({ pid, ports: [], queryFailed: true });
      continue;
    }
    if (!looksLikeFigmaConsoleMcp(entry.command)) continue;

    const npmExecPid = entry.ppid;
    const ownerPid = resolveOwnerPidWindows(npmExecPid);
    const isOrphan = isOwnerGone(ownerPid, 'win32');
    results.push({ pid, ports: [], npmExecPid, ownerPid, isOrphan, queryFailed: false, command: entry.command });
  }
  return results;
}

function scan() {
  return process.platform === 'win32' ? scanWindows() : scanPosix();
}

// pid <= 1 一律拒殺：pid 1 是 launchd／init（POSIX）或系統保留 pid，這支
// 腳本唯一目的是清理殘留的 figma-console-mcp process，絕不能對系統行程送
// 訊號。npmExecPid 在「npm exec 已經先於 target 消失、target 被直接
// reparent 到 1」的情況下就會被記成 1（見 resolveOwnerPidPosix 的 PID 1
// 捷徑），這種情況下 npm exec 這一層本來就沒有東西可殺，不是漏掉沒清。
function killPid(pid) {
  if (!Number.isInteger(pid) || pid <= 1) return true; // 沒有目標可殺，視為「無需清理」而非失敗
  try {
    process.kill(pid, 'SIGTERM');
    return true;
  } catch (err) {
    return err.code === 'ESRCH'; // 已經不在了，等同清理成功
  }
}

function main() {
  const shouldKill = process.argv.includes('--kill');
  const results = scan();

  if (results.length === 0) {
    console.log(`9223–9232 範圍內沒有偵測到 figma-console-mcp 的監聽 process。`);
    return;
  }

  const orphans = results.filter((r) => !r.queryFailed && r.isOrphan);
  const alive = results.filter((r) => !r.queryFailed && !r.isOrphan);
  const unknown = results.filter((r) => r.queryFailed);

  console.log(`偵測到 ${results.length} 個 figma-console-mcp 相關 process：`);
  for (const r of orphans) {
    console.log(`  [孤兒] pid ${r.pid}（port ${r.ports.join(', ') || '?'}, npm exec pid ${r.npmExecPid}, owner pid ${r.ownerPid} 已消失）`);
  }
  for (const r of alive) {
    console.log(`  [使用中] pid ${r.pid}（port ${r.ports.join(', ') || '?'}, owner pid ${r.ownerPid} 仍存活，保留）`);
  }
  for (const r of unknown) {
    console.log(`  [無法判定] pid ${r.pid}（血緣查詢失敗，保守視為非孤兒，保留）`);
  }

  if (orphans.length === 0) {
    console.log('沒有可清理的孤兒 instance。');
    return;
  }

  if (!shouldKill) {
    console.log(`\n未帶 --kill，僅回報不清理。確認上述孤兒清單無誤後，重跑並加上 --kill 才會實際送出 SIGTERM。`);
    return;
  }

  for (const r of orphans) {
    const targetKilled = killPid(r.pid);
    // npmExecPid 為 1 代表 npm exec 這一層本來就已經不存在（target 直接被
    // reparent 到 init），沒有東西可殺，不當作第二個清理動作回報。
    const hasNpmExecTarget = Number.isInteger(r.npmExecPid) && r.npmExecPid > 1;
    const parentKilled = hasNpmExecTarget ? killPid(r.npmExecPid) : true;
    const parentMsg = hasNpmExecTarget
      ? `，npm exec pid ${r.npmExecPid} 送出 SIGTERM${parentKilled ? '' : '（失敗）'}`
      : '';
    console.log(`  已對 pid ${r.pid} 送出 SIGTERM${targetKilled ? '' : '（失敗）'}${parentMsg}`);
  }
}

const isMain = typeof process !== 'undefined' && process.argv[1] && process.argv[1].endsWith('cleanup-figma-console-mcp.js');

if (isMain) {
  main();
}

export {
  looksLikeFigmaConsoleMcp,
  isOwnerGone,
  parseLsofListeners,
  parsePosixProcessTable,
  resolveOwnerPidPosix,
  listPosixListeners,
  listPosixProcessTable,
  scanPosix,
  PLUGIN_SCAN_PORT_RANGE,
};
