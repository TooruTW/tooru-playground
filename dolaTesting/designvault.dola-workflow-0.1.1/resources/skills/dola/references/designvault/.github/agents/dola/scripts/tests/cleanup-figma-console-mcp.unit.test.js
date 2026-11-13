/**
 * cleanup-figma-console-mcp.js 單元測試：只驗證純判定邏輯（孤兒判定、指令列
 * 比對、lsof/ps 輸出解析），不呼叫真實 lsof/ps/wmic，也不對任何真實 process
 * 送訊號。
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';

import {
  looksLikeFigmaConsoleMcp,
  isOwnerGone,
  parseLsofListeners,
  parsePosixProcessTable,
  resolveOwnerPidPosix,
} from '../cleanup-figma-console-mcp.js';
import { isProcessAlive } from '../setup-figma-console-mcp.js';

// 已經結束的真實 pid 是最誠實的「確定已死」測試素材——比寫死一個大數字更
// 可信，寫死的數字有機率剛好撞上跑測試機器上真的存活的 process。
function getDeadPid() {
  return spawnSync(process.execPath, ['-e', '0']).pid;
}

describe('looksLikeFigmaConsoleMcp', () => {
  test('完整 npx 指令列命中', () => {
    assert.equal(looksLikeFigmaConsoleMcp('npx -y figma-console-mcp@latest'), true);
  });

  test('完整可執行檔路徑命中', () => {
    assert.equal(
      looksLikeFigmaConsoleMcp('node /Users/x/.npm/_npx/abcd/node_modules/.bin/figma-console-mcp'),
      true
    );
  });

  test('chrome-devtools-mcp 指令列不命中', () => {
    assert.equal(
      looksLikeFigmaConsoleMcp('node /opt/chrome-devtools-mcp/dist/index.js --remote-debugging-port=9223'),
      false
    );
  });

  test('截斷成 node 的字串不命中（不足以判斷，寧可漏抓不誤殺）', () => {
    assert.equal(looksLikeFigmaConsoleMcp('node'), false);
  });

  test('非字串輸入不命中', () => {
    assert.equal(looksLikeFigmaConsoleMcp(undefined), false);
    assert.equal(looksLikeFigmaConsoleMcp(null), false);
  });
});

describe('isOwnerGone', () => {
  test('owner 為 null／undefined 視為已消失（孤兒）', () => {
    assert.equal(isOwnerGone(null), true);
    assert.equal(isOwnerGone(undefined), true);
  });

  test('POSIX 下 owner pid 為 1（reparent 到 init／launchd）視為孤兒', () => {
    assert.equal(isOwnerGone(1, 'darwin'), true);
    assert.equal(isOwnerGone(1, 'linux'), true);
  });

  test('Windows 下 owner pid 為 1 不套用 POSIX 特判，改用存活檢查', () => {
    // 驗證的是「沒有被 POSIX 的固定特判短路」——Windows 分支應該直接委派
    // 給 isProcessAlive，而不是不管平台一律把 pid 1 當孤兒。
    assert.equal(isOwnerGone(1, 'win32'), !isProcessAlive(1));
  });

  test('owner pid 對應已結束的真實 process 視為孤兒', () => {
    assert.equal(isOwnerGone(getDeadPid()), true);
  });

  test('owner pid 對應仍存活的 process（自己）視為使用中，不是孤兒', () => {
    assert.equal(isOwnerGone(process.pid), false);
  });
});

describe('parseLsofListeners', () => {
  test('跳過表頭，pid 轉為數字，回傳 {pid, port}', () => {
    const raw = [
      'COMMAND   PID   USER   FD   TYPE   DEVICE SIZE/OFF NODE NAME',
      'node    12345   soda   23u  IPv4 0x1234      0t0  TCP *:9224 (LISTEN)',
      'node    12345   soda   24u  IPv6 0x5678      0t0  TCP *:9224 (LISTEN)',
    ].join('\n');

    const result = parseLsofListeners(raw);

    assert.equal(result.length, 2);
    assert.deepEqual(result[0], { pid: 12345, port: 9224 });
    assert.deepEqual(result[1], { pid: 12345, port: 9224 });
  });

  test('非數字 pid 的行（格式不符預期）被濾除，不拋錯', () => {
    const raw = ['COMMAND PID USER', 'weird-line-with-no-real-columns'].join('\n');
    assert.deepEqual(parseLsofListeners(raw), []);
  });

  test('空字串輸入回傳空陣列', () => {
    assert.deepEqual(parseLsofListeners(''), []);
  });

  test('只有表頭、無資料列時回傳空陣列', () => {
    assert.deepEqual(parseLsofListeners('COMMAND PID USER FD TYPE DEVICE SIZE/OFF NODE NAME'), []);
  });
});

describe('parsePosixProcessTable', () => {
  test('解析 pid/ppid/command 三欄，command 允許含空白', () => {
    const raw = [
      '  501     1 /sbin/launchd',
      '12345 54321 npx -y figma-console-mcp@latest',
      '54321   501 npm exec figma-console-mcp',
    ].join('\n');

    const table = parsePosixProcessTable(raw);

    assert.equal(table.size, 3);
    assert.deepEqual(table.get(12345), { ppid: 54321, command: 'npx -y figma-console-mcp@latest' });
    assert.deepEqual(table.get(54321), { ppid: 501, command: 'npm exec figma-console-mcp' });
  });

  test('格式不符的行被略過', () => {
    const table = parsePosixProcessTable('not-a-valid-ps-line\n\n');
    assert.equal(table.size, 0);
  });
});

describe('resolveOwnerPidPosix（往上兩層取得 owner pid）', () => {
  test('正常血緣：targetPid → npm exec → owner，回傳 owner pid', () => {
    const table = new Map([
      [100, { ppid: 200, command: 'npx -y figma-console-mcp@latest' }], // target
      [200, { ppid: 300, command: 'npm exec figma-console-mcp' }], // npm exec
      [300, { ppid: 1, command: '-zsh' }], // owner（原始 session）
    ]);
    assert.equal(resolveOwnerPidPosix(100, table), 300);
  });

  test('npm exec 已經被 reparent 到 PID 1：不需要再往上查，owner 直接視為 1', () => {
    const table = new Map([[100, { ppid: 1, command: 'npx -y figma-console-mcp@latest' }]]);
    assert.equal(resolveOwnerPidPosix(100, table), 1);
  });

  test('npm exec 這一層在快照裡已經找不到：owner 視為已消失（null）', () => {
    const table = new Map([[100, { ppid: 200, command: 'npx -y figma-console-mcp@latest' }]]);
    assert.equal(resolveOwnerPidPosix(100, table), null);
  });

  test('targetPid 自己已經不在快照裡（極端競態）：owner 視為已消失（null）', () => {
    const table = new Map();
    assert.equal(resolveOwnerPidPosix(999, table), null);
  });
});
