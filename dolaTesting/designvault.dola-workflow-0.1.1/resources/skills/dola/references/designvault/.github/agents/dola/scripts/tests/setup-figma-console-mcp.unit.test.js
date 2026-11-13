/**
 * setup-figma-console-mcp.js 單元測試：只驗證硬化過的 write path
 * （pid-liveness lock / atomic write / chmod），不觸碰
 * findFreePortInPluginRange 的真實 port scan 或 extractPlugin 的
 * npx child_process。
 *
 * 每個測試都在 mkdtemp 出的暫存目錄下操作，不依賴使用者真實的
 * ~/.claude.json，避免測試汙染或依賴跑測試機器的狀態。
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, existsSync, readFileSync, writeFileSync, mkdirSync, statSync, utimesSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

import {
  acquireLock,
  releaseLock,
  isProcessAlive,
  atomicWriteFileSync,
  writeMcpConfig,
  writeJsonMcpConfig,
  upsertTomlTable,
  findTomlTableRange,
  writeCodexConfig,
  diagnosePort,
  resolveFigmaConsoleLaunch,
  npxLaunch,
  buildCodexFigmaBlock,
  FIGMA_CONSOLE_MCP_VERSION,
} from '../setup-figma-console-mcp.js';

function makeTmpDir() {
  return mkdtempSync(join(tmpdir(), 'figma-mcp-setup-test-'));
}

// Windows 沒有 POSIX 的細粒度權限位：fs.chmod 只認 read-only 旗標，
// statSync().mode & 0o777 一律回 0o666。斷言 0o600 在 Windows 必然失敗，
// 而那是平台差異、不是 write path 有缺陷。
//
// 選擇「跳過並註明」而非放寬成 0o666：後者會讓這條斷言在 POSIX 上也
// 形同虛設，等於用假綠燈換掉真檢查。權限收斂本來就只在 POSIX 可驗證。
const isWindows = process.platform === 'win32';

// rename 到一個既存目錄時，POSIX 丟 EISDIR、Windows 丟 EPERM。
// 兩者都代表同一件事：rename 這一步失敗了。測試要驗的是「失敗時 target
// 不受影響」，不是特定 errno 字串。
const RENAME_ONTO_DIR_ERROR = /EISDIR|EPERM/;

// A pid that has already exited is a reliable "definitely dead" test fixture —
// far more honest than a hardcoded large number, which risks colliding with a
// real running process on the test machine.
function getDeadPid() {
  return spawnSync(process.execPath, ['-e', '0']).pid;
}

describe('atomicWriteFileSync', () => {
  test('一般寫入成功，且落地檔案 mode 為 600', () => {
    const dir = makeTmpDir();
    const target = join(dir, 'claude.json');

    atomicWriteFileSync(target, JSON.stringify({ hello: 'world' }), 0o600);

    assert.equal(readFileSync(target, 'utf8'), JSON.stringify({ hello: 'world' }));
    if (!isWindows) {
      assert.equal(statSync(target).mode & 0o777, 0o600);
    }
    rmSync(dir, { recursive: true, force: true });
  });

  test('rename 失敗時，target 完全不受影響（temp 已寫入但尚未 rename 過去）', () => {
    // 用「target 剛好是一個目錄」逼出真實的 EISDIR，不 mock fs —— 藉此驗證
    // atomicWriteFileSync 是先把新內容寫進 temp file、再靠 rename 換過去
    // 的兩步驟：只要 rename 那一步失敗，target（原檔案／原目錄）必然
    // 停留在寫入前的狀態，不會出現半寫入的結果。
    const dir = makeTmpDir();
    const target = join(dir, 'claude.json');
    mkdirSync(target);
    writeFileSync(join(target, 'marker'), 'original-untouched');

    assert.throws(() => atomicWriteFileSync(target, 'new content', 0o600), RENAME_ONTO_DIR_ERROR);

    assert.ok(statSync(target).isDirectory(), 'target 應維持原樣（目錄），不能被新內容取代');
    assert.equal(readFileSync(join(target, 'marker'), 'utf8'), 'original-untouched');

    const tempLeftovers = readdirSync(dir).filter((name) => name.startsWith('claude.json.') && name.endsWith('.tmp'));
    assert.equal(tempLeftovers.length, 1, 'temp file 應該已經寫入成功（rename 失敗前的那一步）');
    assert.equal(readFileSync(join(dir, tempLeftovers[0]), 'utf8'), 'new content');

    rmSync(dir, { recursive: true, force: true });
  });
});

describe('isProcessAlive', () => {
  test('目前的 process 視為存活', () => {
    assert.equal(isProcessAlive(process.pid), true);
  });

  test('已經結束的 process 視為死亡', () => {
    assert.equal(isProcessAlive(getDeadPid()), false);
  });

  test('非整數輸入（格式錯誤的 lock 內容）一律視為死亡，可回收', () => {
    assert.equal(isProcessAlive(NaN), false);
  });

  test('pid 0 或負數視為死亡，不會被當成「目前的 process group」而永遠判活', () => {
    // crash 在 open('wx') 建檔之後、writeFileSync 真正寫入 pid 之前，會留下
    // 一個空的 lock file。Number('') 是 0，kill(0, 0) 打的是呼叫者自己的
    // process group，永遠「成功」——若不特判，這種空檔會被誤判成永遠存活。
    assert.equal(isProcessAlive(0), false);
    assert.equal(isProcessAlive(-1), false);
  });
});

describe('acquireLock / releaseLock', () => {
  test('lock 被存活的程序持有時會 retry，直到對方釋放才成功取得', async () => {
    const dir = makeTmpDir();
    const lockPath = join(dir, 'claude.json.lock');
    writeFileSync(lockPath, String(process.pid)); // 用「自己」的 pid 模擬確實存活的持有者

    const acquired = acquireLock(lockPath, { retryMs: 20, timeoutMs: 3000 });
    setTimeout(() => releaseLock(lockPath), 150); // 模擬對方在 150ms 後釋放

    await acquired;

    assert.ok(existsSync(lockPath), '拿到 lock 後應該由自己重新建立 lock file');
    assert.equal(readFileSync(lockPath, 'utf8'), String(process.pid));

    releaseLock(lockPath);
    assert.ok(!existsSync(lockPath));
    rmSync(dir, { recursive: true, force: true });
  });

  test('lock 的持有者 pid 已死時直接回收，不用等 timeout', async () => {
    const dir = makeTmpDir();
    const lockPath = join(dir, 'claude.json.lock');
    writeFileSync(lockPath, String(getDeadPid())); // 模擬上一輪跑到一半就被 kill，lock 從未被清掉

    const start = Date.now();
    await acquireLock(lockPath, { retryMs: 20, timeoutMs: 3000 });
    const elapsed = Date.now() - start;

    assert.ok(elapsed < 1000, `死掉的 owner 應該立刻被回收繼續，不應該等到 timeout（耗時 ${elapsed}ms）`);
    assert.equal(readFileSync(lockPath, 'utf8'), String(process.pid));

    releaseLock(lockPath);
    rmSync(dir, { recursive: true, force: true });
  });

  test('lock 一直被存活的 pid 持有且未釋放時，最終會依 timeout 拋錯而不是永遠卡住', async () => {
    const dir = makeTmpDir();
    const lockPath = join(dir, 'claude.json.lock');
    writeFileSync(lockPath, String(process.pid));

    await assert.rejects(
      acquireLock(lockPath, { retryMs: 20, timeoutMs: 150 }),
      /Timed out waiting for lock/
    );

    rmSync(dir, { recursive: true, force: true });
  });

  test('lock 內容是空字串（crash 在建檔與寫入 pid 之間）時直接回收，不會誤判成永遠存活', async () => {
    const dir = makeTmpDir();
    const lockPath = join(dir, 'claude.json.lock');
    writeFileSync(lockPath, ''); // 模擬 open('wx') 之後、writeFileSync(pid) 之前就被 kill

    const start = Date.now();
    await acquireLock(lockPath, { retryMs: 20, timeoutMs: 3000 });
    const elapsed = Date.now() - start;

    assert.ok(elapsed < 1000, `空字串 lock 應該立刻被回收，不應該等到 timeout（耗時 ${elapsed}ms）`);
    assert.equal(readFileSync(lockPath, 'utf8'), String(process.pid));

    releaseLock(lockPath);
    rmSync(dir, { recursive: true, force: true });
  });

  test('pid 被 OS 回收給存活的無關程序時，超過 maxAgeMs 仍會強制回收，不會永遠卡住', async () => {
    // 模擬「pid reuse」的病理情境：lock 記錄的 pid 現在真的活著（就是這個
    // 測試程序自己），但那其實是別的、跟原持有者無關的程序碰巧分到同一個
    // pid —— isProcessAlive 單獨判斷會永遠回報「活著」。maxAgeMs 是最後一
    // 道保險，不管 isProcessAlive 怎麼說，鎖老到這個門檻就直接回收。
    const dir = makeTmpDir();
    const lockPath = join(dir, 'claude.json.lock');
    writeFileSync(lockPath, String(process.pid)); // 存活的 pid，但下面把 mtime 弄得很舊
    const longAgo = new Date(Date.now() - 10_000);
    utimesSync(lockPath, longAgo, longAgo);

    const start = Date.now();
    await acquireLock(lockPath, { retryMs: 20, timeoutMs: 3000, maxAgeMs: 5000 });
    const elapsed = Date.now() - start;

    assert.ok(elapsed < 1000, `超過 maxAgeMs 應該立刻回收，不應該等到 timeout（耗時 ${elapsed}ms）`);
    assert.equal(readFileSync(lockPath, 'utf8'), String(process.pid));

    releaseLock(lockPath);
    rmSync(dir, { recursive: true, force: true });
  });
});

describe('writeMcpConfig（read-modify-write + lock + atomic write + chmod 的整合路徑）', () => {
  test('正常寫入：合併 mcpServers、落地 mode 600、寫完釋放 lock', async () => {
    const dir = makeTmpDir();
    const claudeConfigPath = join(dir, 'claude.json');
    writeFileSync(claudeConfigPath, JSON.stringify({ mcpServers: { other: { command: 'noop' } } }));

    await writeMcpConfig({ claudeConfigPath, token: 'figd_test_token', freePort: 9223 });

    const config = JSON.parse(readFileSync(claudeConfigPath, 'utf8'));
    assert.equal(config.mcpServers.other.command, 'noop', '既有、不相關的 MCP server entry 不該被洗掉');
    assert.equal(config.mcpServers['figma-console'].env.FIGMA_ACCESS_TOKEN, 'figd_test_token');
    if (!isWindows) {
      assert.equal(statSync(claudeConfigPath).mode & 0o777, 0o600);
    }
    assert.ok(!existsSync(`${claudeConfigPath}.lock`), '成功寫完後 lock file 必須被清掉');

    rmSync(dir, { recursive: true, force: true });
  });

  test('freePort 偏離預設埠時會寫入 FIGMA_WS_PORT', async () => {
    const dir = makeTmpDir();
    const claudeConfigPath = join(dir, 'claude.json');

    await writeMcpConfig({ claudeConfigPath, token: 'figd_test_token', freePort: 9225 });

    const config = JSON.parse(readFileSync(claudeConfigPath, 'utf8'));
    assert.equal(config.mcpServers['figma-console'].env.FIGMA_WS_PORT, '9225');

    rmSync(dir, { recursive: true, force: true });
  });

  test('既有官方 Figma MCP 條目（"figma"）只警告、不自動刪除', async () => {
    // 不自動刪：這個 key 判準只有名稱一致，可能誤刪使用者自己配置的同名
    // server，且沒有備份、不可逆——改成只警告，把移除與否交回使用者判斷。
    const dir = makeTmpDir();
    const claudeConfigPath = join(dir, 'claude.json');
    writeFileSync(
      claudeConfigPath,
      JSON.stringify({
        mcpServers: {
          figma: { url: 'https://mcp.figma.com/mcp' },
          other: { command: 'noop' },
        },
      })
    );

    await writeMcpConfig({ claudeConfigPath, token: 'figd_test_token', freePort: 9223 });

    const config = JSON.parse(readFileSync(claudeConfigPath, 'utf8'));
    assert.deepEqual(config.mcpServers.figma, { url: 'https://mcp.figma.com/mcp' }, '既有官方條目必須原樣保留，不能被自動刪除');
    assert.equal(config.mcpServers.other.command, 'noop', '不相關的條目不能被動到');
    assert.ok(config.mcpServers['figma-console']);

    rmSync(dir, { recursive: true, force: true });
  });

  test('即使寫入過程丟錯，lock 仍會在 finally 被釋放', async () => {
    // writeJsonMcpConfig 現在會自動 mkdir 父目錄（Claude Desktop／Codex 首次
    // 設定時目錄本來就不存在），所以「父目錄不存在」不再能逼出寫入失敗——
    // 改用「configPath 本身就是一個目錄」：readFileSync 對目錄必然拋錯，
    // 藉此驗證 writeMcpConfig 的 try/finally 邊界確實包住了整段
    // read-modify-write，不會留下孤兒 lock。
    const dir = makeTmpDir();
    const claudeConfigPath = join(dir, 'claude.json');
    mkdirSync(claudeConfigPath);

    await assert.rejects(writeMcpConfig({ claudeConfigPath, token: 'figd_test_token', freePort: 9223 }));
    assert.ok(!existsSync(`${claudeConfigPath}.lock`), '寫入失敗也不能留下孤兒 lock file');

    rmSync(dir, { recursive: true, force: true });
  });
});

describe('writeJsonMcpConfig（Claude Desktop 走 includeType:false）', () => {
  test('includeType:false 時不寫入 type 欄位', async () => {
    const dir = makeTmpDir();
    const configPath = join(dir, 'claude_desktop_config.json');

    await writeJsonMcpConfig({ configPath, token: 'figd_test_token', freePort: 9223, includeType: false });

    const config = JSON.parse(readFileSync(configPath, 'utf8'));
    assert.equal(config.mcpServers['figma-console'].type, undefined);
    assert.equal(config.mcpServers['figma-console'].env.FIGMA_ACCESS_TOKEN, 'figd_test_token');

    rmSync(dir, { recursive: true, force: true });
  });

  test('目標目錄不存在時會自動建立（模擬 App 剛安裝、目錄剛出現但檔案還沒被建過）', async () => {
    const dir = makeTmpDir();
    const configPath = join(dir, 'Claude', 'claude_desktop_config.json');

    await writeJsonMcpConfig({ configPath, token: 'figd_test_token', freePort: 9223, includeType: false });

    assert.ok(existsSync(configPath));

    rmSync(dir, { recursive: true, force: true });
  });
});

describe('upsertTomlTable（Codex config.toml 的純文字區塊置換）', () => {
  const header = '[mcp_servers.figma-console]';
  const block = [header, 'command = "npx"', 'args = ["-y", "figma-console-mcp@latest"]'].join('\n');

  test('空字串輸入：直接輸出區塊', () => {
    assert.equal(upsertTomlTable('', header, block), `${block}\n`);
  });

  test('檔案裡沒有該 table 時附加在檔尾，且不動既有內容', () => {
    const original = '[other_table]\nfoo = "bar"\n';
    const result = upsertTomlTable(original, header, block);

    assert.ok(result.startsWith(original), '既有內容必須完整保留在前面');
    assert.ok(result.includes(block), '新區塊必須附加進去');
  });

  test('檔案裡已有該 table 時整段置換，且不動前後其他 table', () => {
    const original = [
      '[other_before]',
      'a = 1',
      '',
      header,
      'command = "old-command"',
      'stale = "value"',
      '',
      '[other_after]',
      'b = 2',
      '',
    ].join('\n');

    const result = upsertTomlTable(original, header, block);

    assert.ok(result.includes('[other_before]'), '前面的 table 不能被動到');
    assert.ok(result.includes('[other_after]'), '後面的 table 不能被動到');
    assert.ok(result.includes('b = 2'), '後面 table 的內容必須完整保留');
    assert.ok(!result.includes('old-command'), '舊 table 內容必須被整段換掉');
    assert.ok(!result.includes('stale'), '舊 table 內容必須被整段換掉');
    assert.equal(result.split(header).length - 1, 1, '不能留下重複的 table header');
  });

  test('遇到目標 table 的巢狀子表（如 [mcp_servers.figma-console.env]）不會提早停在子表上，整段一起置換', () => {
    // 對應抗辯審查的反例：原本的邊界掃描把任何 `[...]` 行都當終點，會在
    // 子表處提早停下，留下殘缺片段；TOML 語意上該殘缺片段仍會讓原本要
    // 整段換掉的 table「陰魂不散」。
    const original = [
      header,
      'command = "old-command"',
      '',
      '[mcp_servers.figma-console.env]',
      'STALE_VAR = "should-be-gone"',
      '',
      '[other_after]',
      'b = 2',
      '',
    ].join('\n');

    const result = upsertTomlTable(original, header, block);

    assert.ok(!result.includes('STALE_VAR'), '子表內容屬於同一個邏輯 table，必須一起被換掉');
    assert.ok(!result.includes('[mcp_servers.figma-console.env]'));
    assert.ok(result.includes('[other_after]'), '不相關的 table 不能被動到');
  });

  test('多行字串裡出現長得像 table header 的文字時，不會被誤判成真的 table 邊界', () => {
    // 對應抗辯審查的反例：純逐行掃描會把 """...""" 字串值內容裡出現的
    // `[...]` 誤判成新 table 開始，把多行字串「腰斬」，產出語法壞掉的
    // TOML。
    const original = [
      '[profile]',
      'notes = """',
      header,
      'this is just prose inside a string value',
      '"""',
      'keep_me = 1',
      '',
      '[other]',
      'b = 2',
      '',
    ].join('\n');

    const result = upsertTomlTable(original, header, block);

    assert.ok(result.includes('notes = """'), '多行字串的開頭不能被切斷');
    assert.ok(result.includes('keep_me = 1'), '多行字串結束後的內容必須完整保留');
    assert.ok(result.includes('[other]'));
    assert.ok(result.includes(block), '目標 table 因為在字串裡沒被找到，應該視為不存在、附加在檔尾');
  });
});

describe('findTomlTableRange（table 邊界偵測，供「偵測既有官方條目」使用）', () => {
  test('沒有該 table 時回傳 null', () => {
    const lines = '[other_table]\nfoo = "bar"\n'.split('\n');
    assert.equal(findTomlTableRange(lines, 'mcp_servers.figma'), null);
  });

  test('找得到 table 時回傳涵蓋巢狀子表的完整範圍', () => {
    const text = [
      '[mcp_servers.figma]',
      'url = "https://mcp.figma.com/mcp"',
      '',
      '[mcp_servers.figma.env]',
      'FIGMA_API_KEY = "figd_official"',
      '',
      '[mcp_servers.other]',
      'command = "noop"',
    ].join('\n');
    const lines = text.split('\n');

    const range = findTomlTableRange(lines, 'mcp_servers.figma');

    assert.ok(range, '應該找到 table');
    const [start, end] = range;
    const covered = lines.slice(start, end).join('\n');
    assert.ok(covered.includes('[mcp_servers.figma]'));
    assert.ok(covered.includes('[mcp_servers.figma.env]'), '子表必須被視為同一個邏輯範圍的一部分');
    assert.ok(!covered.includes('[mcp_servers.other]'), '不相關的 table 不能被涵蓋進去');
  });

  test('容許 header 內有多餘空白或行尾註解', () => {
    const withSpaces = '[ mcp_servers.figma ]\nurl = "x"'.split('\n');
    assert.ok(findTomlTableRange(withSpaces, 'mcp_servers.figma'));

    const withComment = '[mcp_servers.figma] # official\nurl = "x"'.split('\n');
    assert.ok(findTomlTableRange(withComment, 'mcp_servers.figma'));
  });
});

describe('writeCodexConfig（TOML read-modify-write + lock + atomic write + chmod 的整合路徑）', () => {
  test('正常寫入：保留既有 table、落地 mode 600、寫完釋放 lock', async () => {
    const dir = makeTmpDir();
    const configPath = join(dir, 'config.toml');
    writeFileSync(configPath, '[mcp_servers.other]\ncommand = "noop"\n');

    await writeCodexConfig({ configPath, token: 'figd_test_token', freePort: 9223 });

    const text = readFileSync(configPath, 'utf8');
    assert.ok(text.includes('[mcp_servers.other]'), '既有、不相關的 MCP server table 不該被洗掉');
    assert.ok(text.includes('command = "noop"'));
    assert.ok(text.includes('[mcp_servers.figma-console]'));
    assert.ok(text.includes('FIGMA_ACCESS_TOKEN = "figd_test_token"'));
    if (!isWindows) {
      assert.equal(statSync(configPath).mode & 0o777, 0o600);
    }
    assert.ok(!existsSync(`${configPath}.lock`), '成功寫完後 lock file 必須被清掉');

    rmSync(dir, { recursive: true, force: true });
  });

  test('freePort 偏離預設埠時會寫入 FIGMA_WS_PORT', async () => {
    const dir = makeTmpDir();
    const configPath = join(dir, 'config.toml');

    await writeCodexConfig({ configPath, token: 'figd_test_token', freePort: 9225 });

    const text = readFileSync(configPath, 'utf8');
    assert.ok(text.includes('FIGMA_WS_PORT = "9225"'));

    rmSync(dir, { recursive: true, force: true });
  });

  test('重複執行（token 換過）會整段置換舊 entry，不會疊加出兩個 table', async () => {
    const dir = makeTmpDir();
    const configPath = join(dir, 'config.toml');

    await writeCodexConfig({ configPath, token: 'figd_old_token', freePort: 9223 });
    await writeCodexConfig({ configPath, token: 'figd_new_token', freePort: 9223 });

    const text = readFileSync(configPath, 'utf8');
    assert.ok(!text.includes('figd_old_token'));
    assert.ok(text.includes('figd_new_token'));
    assert.equal(text.split('[mcp_servers.figma-console]').length - 1, 1);

    rmSync(dir, { recursive: true, force: true });
  });

  test('token 內含換行等控制字元時會被跳脫，不會產生語法壞掉的多行 TOML 字串', async () => {
    const dir = makeTmpDir();
    const configPath = join(dir, 'config.toml');
    const trickyToken = 'figd_test\ntoken\twith\rcontrol\\chars"quote';

    await writeCodexConfig({ configPath, token: trickyToken, freePort: 9223 });

    const text = readFileSync(configPath, 'utf8');
    const figmaLine = text.split('\n').find((l) => l.includes('FIGMA_ACCESS_TOKEN'));
    assert.ok(figmaLine, '應該找得到 FIGMA_ACCESS_TOKEN 這一行');
    assert.ok(figmaLine.includes('\\n'), '換行必須被跳脫成 \\n 文字，不是字面換行');
    assert.ok(figmaLine.includes('\\t'), 'tab 必須被跳脫');
    assert.ok(figmaLine.includes('\\r'), 'CR 必須被跳脫');
    assert.ok(figmaLine.includes('\\\\'), '反斜線本身也要跳脫');
    assert.ok(figmaLine.includes('\\"'), '雙引號要跳脫');
    assert.ok(/}\s*$/.test(figmaLine), 'env inline table 必須在同一行收尾，證明沒有被字面換行截斷成兩行');

    rmSync(dir, { recursive: true, force: true });
  });

  test('既有官方 [mcp_servers.figma] table 只警告、不自動刪除', async () => {
    const dir = makeTmpDir();
    const configPath = join(dir, 'config.toml');
    writeFileSync(
      configPath,
      [
        '[mcp_servers.figma]',
        'url = "https://mcp.figma.com/mcp"',
        'bearer_token_env_var = "FIGMA_OAUTH_TOKEN"',
        '',
        '[mcp_servers.other]',
        'command = "noop"',
        '',
      ].join('\n')
    );

    await writeCodexConfig({ configPath, token: 'figd_test_token', freePort: 9223 });

    const text = readFileSync(configPath, 'utf8');
    assert.ok(text.includes('[mcp_servers.figma]'), '既有官方 table 必須原樣保留，不能被自動刪除');
    assert.ok(text.includes('mcp.figma.com'));
    assert.ok(text.includes('[mcp_servers.other]'), '不相關的 table 不能被動到');
    assert.ok(text.includes('[mcp_servers.figma-console]'));

    rmSync(dir, { recursive: true, force: true });
  });
});

describe('diagnosePort（best-effort，不影響主流程）', () => {
  test('沒人佔用的 port 回傳 null，不拋錯', () => {
    // 不 mock lsof/netstat：這支函式本來就被設計成任何失敗（工具不存在、
    // 沒權限、輸出格式跟預期不同）都吞掉回傳 null，用一個真的沒人監聽的
    // port 直接驗證這個「安全網」成立，比 mock 掉底層指令更誠實。
    assert.equal(diagnosePort(59999), null);
  });
});

describe('resolveFigmaConsoleLaunch（全域安裝 + node 直跑，避免 npx 孤兒程序）', () => {
  // 在暫存目錄偽造一份「已安裝」的全域套件，run 只回傳 npm root，
  // 不碰真實 npm、網路或使用者的全域目錄。
  function fakeGlobalRoot(version) {
    const root = makeTmpDir();
    const pkgDir = join(root, 'figma-console-mcp');
    mkdirSync(join(pkgDir, 'dist'), { recursive: true });
    writeFileSync(join(pkgDir, 'dist', 'local.js'), '');
    writeFileSync(join(pkgDir, 'package.json'), JSON.stringify({ version }));
    return { root, entry: join(pkgDir, 'dist', 'local.js') };
  }

  test('已安裝固定版本：不重裝，直接回傳 node + 入口檔絕對路徑', () => {
    const { root, entry } = fakeGlobalRoot(FIGMA_CONSOLE_MCP_VERSION);
    const calls = [];
    const launch = resolveFigmaConsoleLaunch({ run: (cmd) => (calls.push(cmd), root) });

    assert.deepEqual(launch, { command: 'node', args: [entry], viaNpx: false });
    assert.deepEqual(calls, ['npm root -g'], '版本相符時不該再跑 npm install');
    rmSync(root, { recursive: true, force: true });
  });

  test('已安裝但版本不符：重新安裝固定版本', () => {
    const { root, entry } = fakeGlobalRoot('0.0.1');
    const calls = [];
    const launch = resolveFigmaConsoleLaunch({ run: (cmd) => (calls.push(cmd), root) });

    assert.equal(launch.command, 'node');
    assert.deepEqual(launch.args, [entry]);
    assert.ok(calls.some((c) => c === `npm install -g figma-console-mcp@${FIGMA_CONSOLE_MCP_VERSION}`));
    rmSync(root, { recursive: true, force: true });
  });

  test('npm 指令失敗：退回 npx（固定版本、不是 @latest），不中止流程', () => {
    const launch = resolveFigmaConsoleLaunch({
      run: () => {
        throw new Error('EACCES: permission denied');
      },
    });

    assert.equal(launch.command, 'npx');
    assert.deepEqual(launch.args, ['-y', `figma-console-mcp@${FIGMA_CONSOLE_MCP_VERSION}`]);
    assert.equal(launch.viaNpx, true);
  });

  test('安裝指令「成功」但入口檔仍不存在：視為失敗並退回 npx', () => {
    const root = makeTmpDir();
    const launch = resolveFigmaConsoleLaunch({ run: () => root });

    assert.equal(launch.command, 'npx');
    rmSync(root, { recursive: true, force: true });
  });
});

describe('launch 寫入各平台設定', () => {
  const nodeLaunch = { command: 'node', args: ['C:\\Users\\x\\npm\\figma-console-mcp\\dist\\local.js'], viaNpx: false };

  test('JSON（Claude Code）：寫入傳入的 command / args', async () => {
    const dir = makeTmpDir();
    const configPath = join(dir, 'claude.json');

    await writeJsonMcpConfig({ configPath, token: 'figd_t', freePort: 9223, includeType: true, launch: nodeLaunch });

    const entry = JSON.parse(readFileSync(configPath, 'utf8')).mcpServers['figma-console'];
    assert.equal(entry.command, 'node');
    assert.deepEqual(entry.args, nodeLaunch.args);
    rmSync(dir, { recursive: true, force: true });
  });

  test('未傳 launch 時預設為固定版本的 npx，不得出現 @latest', async () => {
    const dir = makeTmpDir();
    const configPath = join(dir, 'claude.json');

    await writeMcpConfig({ claudeConfigPath: configPath, token: 'figd_t', freePort: 9223 });

    const entry = JSON.parse(readFileSync(configPath, 'utf8')).mcpServers['figma-console'];
    assert.deepEqual({ command: entry.command, args: entry.args }, { command: npxLaunch().command, args: npxLaunch().args });
    assert.ok(!JSON.stringify(entry.args).includes('latest'));
    rmSync(dir, { recursive: true, force: true });
  });

  test('TOML（Codex）：Windows 反斜線路徑會被跳脫，且 args 是合法的單行陣列', () => {
    const block = buildCodexFigmaBlock('figd_t', 9223, nodeLaunch);

    assert.match(block, /^command = "node"$/m);
    assert.match(block, /^args = \["C:\\\\Users\\\\x\\\\npm\\\\figma-console-mcp\\\\dist\\\\local\.js"\]$/m);
  });

  test('TOML（Codex）：npx 退路帶固定版本', () => {
    const block = buildCodexFigmaBlock('figd_t', 9223, npxLaunch());

    assert.match(block, /^command = "npx"$/m);
    assert.ok(block.includes(`figma-console-mcp@${FIGMA_CONSOLE_MCP_VERSION}`));
    assert.ok(!block.includes('latest'));
  });
});
