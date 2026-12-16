/**
 * setup-illustrator-mcp.js 單元測試：只驗證 config write path、路徑推導與
 * 同名條目改指提醒，不觸碰 build()（會 spawn pnpm 真的建置）或 main()
 * （會依實際平台決定行為）。
 *
 * 每個測試都在 mkdtemp 出的暫存目錄下操作，不依賴使用者真實的
 * ~/.claude.json 或 ~/.codex/config.toml。
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, existsSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, isAbsolute } from 'node:path';

import {
  SERVER_NAME,
  SERVER_DIR,
  ENTRY_POINT,
  platformSupported,
  portablePath,
  describeRepoint,
  jsonEntryPath,
  codexEntryPath,
  writeJsonHost,
  writeCodexHost,
} from '../setup-illustrator-mcp.js';

function makeTmpDir() {
  return mkdtempSync(join(tmpdir(), 'illustrator-mcp-setup-test-'));
}

const EXPECTED_ENTRY = portablePath(ENTRY_POINT);

describe('platformSupported', () => {
  test('只有 win32 成立', () => {
    assert.equal(platformSupported('win32'), true);
    assert.equal(platformSupported('darwin'), false);
    assert.equal(platformSupported('linux'), false);
  });
});

describe('路徑推導', () => {
  test('SERVER_DIR 指向 repo 內的 tools/illustrator-mcp，且不含使用者專屬絕對路徑硬編碼', () => {
    assert.ok(isAbsolute(SERVER_DIR), 'SERVER_DIR 應為絕對路徑（由腳本自身位置推導而來）');
    assert.ok(
      portablePath(SERVER_DIR).endsWith('/tools/illustrator-mcp'),
      `SERVER_DIR 結尾應為 /tools/illustrator-mcp，實際為 ${SERVER_DIR}`
    );
  });

  test('vendored 原始碼確實存在於推導出的位置', () => {
    assert.ok(existsSync(join(SERVER_DIR, 'package.json')), 'tools/illustrator-mcp/package.json 應存在');
  });

  test('ENTRY_POINT 指向 dist/index.js', () => {
    assert.ok(EXPECTED_ENTRY.endsWith('/tools/illustrator-mcp/dist/index.js'));
  });

  test('portablePath 把反斜線一律換成正斜線', () => {
    assert.equal(portablePath('D:\\a\\b\\c.js'), 'D:/a/b/c.js');
    assert.equal(portablePath('/already/posix.js'), '/already/posix.js');
  });
});

describe('describeRepoint', () => {
  test('舊路徑與新路徑相同時不提醒', () => {
    assert.equal(describeRepoint('D:/x/dist/index.js', 'D:/x/dist/index.js'), null);
  });

  test('舊路徑不同時回傳舊路徑供提醒', () => {
    assert.equal(describeRepoint('D:/CC/illustrator-mcp/dist/index.js', EXPECTED_ENTRY), 'D:/CC/illustrator-mcp/dist/index.js');
  });

  test('沒有舊值或舊值不是字串時不提醒', () => {
    assert.equal(describeRepoint(null, EXPECTED_ENTRY), null);
    assert.equal(describeRepoint(undefined, EXPECTED_ENTRY), null);
    assert.equal(describeRepoint(123, EXPECTED_ENTRY), null);
  });
});

describe('jsonEntryPath', () => {
  test('取得既有條目的第一個 arg', () => {
    assert.equal(jsonEntryPath({ command: 'node', args: ['D:/old/index.js'] }), 'D:/old/index.js');
  });

  test('條目缺少、args 非陣列或元素非字串時回 null', () => {
    assert.equal(jsonEntryPath(undefined), null);
    assert.equal(jsonEntryPath({ command: 'node' }), null);
    assert.equal(jsonEntryPath({ args: 'not-an-array' }), null);
    assert.equal(jsonEntryPath({ args: [42] }), null);
  });
});

describe('codexEntryPath', () => {
  test('從既有 table 取出 args 路徑', () => {
    const toml = ['[mcp_servers.illustrator]', 'command = "node"', 'args = ["D:/old/dist/index.js"]'].join('\n');
    assert.equal(codexEntryPath(toml), 'D:/old/dist/index.js');
  });

  test('沒有本 server 的 table 時回 null', () => {
    assert.equal(codexEntryPath('[mcp_servers.figma-console]\ncommand = "npx"\n'), null);
    assert.equal(codexEntryPath(''), null);
  });

  test('只讀本 server 的 table，不誤取其他 server 的 args', () => {
    const toml = [
      '[mcp_servers.figma-console]',
      'command = "npx"',
      'args = ["-y", "figma-console-mcp@latest"]',
      '',
      '[mcp_servers.illustrator]',
      'command = "node"',
      'args = ["D:/mine/dist/index.js"]',
    ].join('\n');
    assert.equal(codexEntryPath(toml), 'D:/mine/dist/index.js');
  });
});

describe('writeJsonHost', () => {
  test('寫入本 server 條目，且不動既有的其他 MCP 條目', async () => {
    const dir = makeTmpDir();
    const configPath = join(dir, '.claude.json');
    writeFileSync(
      configPath,
      JSON.stringify({
        mcpServers: { 'figma-console': { command: 'npx', args: ['-y', 'figma-console-mcp@latest'] } },
        someUnrelatedTopLevelKey: 'keep-me',
      })
    );

    await writeJsonHost({ configPath, includeType: true });

    const config = JSON.parse(readFileSync(configPath, 'utf8'));
    assert.equal(config.mcpServers['figma-console'].command, 'npx', '既有、不相關的 MCP 條目不該被洗掉');
    assert.equal(config.someUnrelatedTopLevelKey, 'keep-me', '設定檔其他頂層欄位不該被洗掉');
    assert.deepEqual(config.mcpServers[SERVER_NAME], {
      command: 'node',
      args: [EXPECTED_ENTRY],
      type: 'stdio',
    });

    rmSync(dir, { recursive: true, force: true });
  });

  test('includeType 為 false 時不寫入 type 欄位（Claude Desktop schema 未定義該欄位）', async () => {
    const dir = makeTmpDir();
    const configPath = join(dir, 'claude_desktop_config.json');

    await writeJsonHost({ configPath, includeType: false });

    const config = JSON.parse(readFileSync(configPath, 'utf8'));
    assert.equal(config.mcpServers[SERVER_NAME].type, undefined);
    assert.deepEqual(config.mcpServers[SERVER_NAME].args, [EXPECTED_ENTRY]);

    rmSync(dir, { recursive: true, force: true });
  });

  test('設定檔不存在時從零建立', async () => {
    const dir = makeTmpDir();
    const configPath = join(dir, 'nested', 'deeper', '.claude.json');

    await writeJsonHost({ configPath, includeType: true });

    assert.ok(existsSync(configPath), '缺少的中間目錄應被建立');
    assert.deepEqual(JSON.parse(readFileSync(configPath, 'utf8')).mcpServers[SERVER_NAME].args, [EXPECTED_ENTRY]);

    rmSync(dir, { recursive: true, force: true });
  });

  test('帶 BOM 的既有設定檔仍可解析，不因不可見字元中斷', async () => {
    const dir = makeTmpDir();
    const configPath = join(dir, '.claude.json');
    writeFileSync(configPath, '\uFEFF' + JSON.stringify({ mcpServers: { other: { command: 'noop' } } }));

    await writeJsonHost({ configPath, includeType: true });

    const config = JSON.parse(readFileSync(configPath, 'utf8'));
    assert.equal(config.mcpServers.other.command, 'noop');
    assert.ok(config.mcpServers[SERVER_NAME]);

    rmSync(dir, { recursive: true, force: true });
  });

  test('同名條目原本指向別處時仍會覆寫成本 repo 副本', async () => {
    const dir = makeTmpDir();
    const configPath = join(dir, '.claude.json');
    writeFileSync(
      configPath,
      JSON.stringify({ mcpServers: { [SERVER_NAME]: { command: 'node', args: ['D:/CC/illustrator-mcp/dist/index.js'] } } })
    );

    await writeJsonHost({ configPath, includeType: true });

    assert.deepEqual(JSON.parse(readFileSync(configPath, 'utf8')).mcpServers[SERVER_NAME].args, [EXPECTED_ENTRY]);

    rmSync(dir, { recursive: true, force: true });
  });

  test('寫完釋放 lock，不留下 .lock 殘留', async () => {
    const dir = makeTmpDir();
    const configPath = join(dir, '.claude.json');

    await writeJsonHost({ configPath, includeType: true });

    assert.equal(existsSync(`${configPath}.lock`), false);

    rmSync(dir, { recursive: true, force: true });
  });
});

describe('writeCodexHost', () => {
  test('寫入本 server 的 table，且不動既有的其他 table', async () => {
    const dir = makeTmpDir();
    const configPath = join(dir, 'config.toml');
    writeFileSync(
      configPath,
      ['model = "gpt-5"', '', '[mcp_servers.figma-console]', 'command = "npx"', 'args = ["-y", "figma-console-mcp@latest"]', ''].join('\n')
    );

    await writeCodexHost({ configPath });

    const text = readFileSync(configPath, 'utf8');
    assert.match(text, /^model = "gpt-5"$/m, '不相關的頂層設定不該被洗掉');
    assert.match(text, /\[mcp_servers\.figma-console\]/, '既有的其他 MCP table 不該被洗掉');
    assert.match(text, /\[mcp_servers\.illustrator\]/);
    assert.equal(codexEntryPath(text), EXPECTED_ENTRY);

    rmSync(dir, { recursive: true, force: true });
  });

  test('重複執行不會產生第二個同名 table', async () => {
    const dir = makeTmpDir();
    const configPath = join(dir, 'config.toml');

    await writeCodexHost({ configPath });
    await writeCodexHost({ configPath });

    const occurrences = readFileSync(configPath, 'utf8').match(/\[mcp_servers\.illustrator\]/g) || [];
    assert.equal(occurrences.length, 1, 'upsert 應取代既有 table，而非追加');

    rmSync(dir, { recursive: true, force: true });
  });

  test('路徑以 TOML 合法字串寫入，反斜線已由 portablePath 消除', async () => {
    const dir = makeTmpDir();
    const configPath = join(dir, 'config.toml');

    await writeCodexHost({ configPath });

    const argsLine = readFileSync(configPath, 'utf8')
      .split('\n')
      .find((l) => l.startsWith('args = '));
    assert.ok(argsLine, 'args 行應存在');
    assert.equal(argsLine.includes('\\'), false, 'args 行不應含反斜線');

    rmSync(dir, { recursive: true, force: true });
  });

  test('寫完釋放 lock，不留下 .lock 殘留', async () => {
    const dir = makeTmpDir();
    const configPath = join(dir, 'config.toml');

    await writeCodexHost({ configPath });

    assert.equal(existsSync(`${configPath}.lock`), false);

    rmSync(dir, { recursive: true, force: true });
  });
});
