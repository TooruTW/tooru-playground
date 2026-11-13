/**
 * color-scale.js 單元測試（RGB 路由，2–3 色模式）
 * 使用 Node.js 內建 node:test + node:assert/strict。
 * 執行：node --test .github/skills/color-scale/tests/
 * 覆蓋率：node --test --experimental-test-coverage .github/skills/color-scale/tests/
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

import {
  parseHex,
  lerp,
  lerpRgb,
  rgbToHex,
  perceivedLuminance,
  generateColorScale,
} from '../color-scale.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SCRIPT_PATH = path.join(__dirname, '..', 'color-scale.js');

function runCli(stdinPayload) {
  return spawnSync(process.execPath, [SCRIPT_PATH], {
    input: stdinPayload,
    encoding: 'utf8',
  });
}

describe('parseHex', () => {
  test('解析標準 6 碼 HEX', () => {
    assert.deepEqual(parseHex('#3366ff'), [51, 102, 255]);
  });

  test('解析大寫 6 碼 HEX', () => {
    assert.deepEqual(parseHex('#3366FF'), [51, 102, 255]);
  });

  test('解析短碼 3 碼 HEX 並展開', () => {
    assert.deepEqual(parseHex('#f00'), [255, 0, 0]);
  });

  test('非字串輸入拋出錯誤', () => {
    assert.throws(() => parseHex(123), /Invalid color: expected a string/);
  });

  test('非 HEX 格式字串拋出錯誤', () => {
    assert.throws(() => parseHex('not-a-color'), /Invalid HEX color/);
  });

  test('缺少 # 前綴視為無效格式', () => {
    assert.throws(() => parseHex('3366ff'), /Invalid HEX color/);
  });
});

describe('lerp', () => {
  test('t=0 回傳起點', () => {
    assert.equal(lerp(0, 100, 0), 0);
  });

  test('t=1 回傳終點', () => {
    assert.equal(lerp(0, 100, 1), 100);
  });

  test('t=0.5 回傳中點', () => {
    assert.equal(lerp(0, 100, 0.5), 50);
  });
});

describe('lerpRgb', () => {
  test('三分量各自插值並四捨五入為整數', () => {
    assert.deepEqual(lerpRgb([0, 0, 0], [255, 255, 255], 0.5), [128, 128, 128]);
  });

  test('t=0 回傳第一個顏色', () => {
    assert.deepEqual(lerpRgb([10, 20, 30], [200, 200, 200], 0), [10, 20, 30]);
  });
});

describe('rgbToHex', () => {
  test('三分量補零為兩位', () => {
    assert.equal(rgbToHex([0, 0, 0]), '#000000');
  });

  test('一般數值轉換正確', () => {
    assert.equal(rgbToHex([51, 102, 255]), '#3366ff');
  });

  test('個位數需補零', () => {
    assert.equal(rgbToHex([1, 2, 3]), '#010203');
  });
});

describe('perceivedLuminance', () => {
  test('黑色亮度為 0', () => {
    assert.equal(perceivedLuminance([0, 0, 0]), 0);
  });

  test('白色亮度為 1', () => {
    assert.equal(perceivedLuminance([255, 255, 255]), 1);
  });

  test('純綠色亮度依權重計算', () => {
    assert.ok(Math.abs(perceivedLuminance([0, 255, 0]) - 0.587) < 1e-9);
  });
});

describe('generateColorScale', () => {
  test('產出九個 stop，皆含 hex/oklch/rgb 欄位', () => {
    const result = generateColorScale('#0f172a', '#6366f1', '#e0e7ff');
    const stops = ['100', '200', '300', '400', '500', '600', '700', '800', '900'];
    assert.deepEqual(Object.keys(result.colorScale).sort(), stops.sort());
    for (const stop of stops) {
      const entry = result.colorScale[stop];
      assert.match(entry.hex, /^#[0-9a-f]{6}$/);
      assert.equal(entry.oklch, null);
      assert.equal(entry.rgb.length, 3);
    }
  });

  test('900/500/100 端點分別對應 dark/medium/light 原色', () => {
    const result = generateColorScale('#0f172a', '#6366f1', '#e0e7ff');
    assert.equal(result.colorScale['900'].hex, '#0f172a');
    assert.equal(result.colorScale['500'].hex, '#6366f1');
    assert.equal(result.colorScale['100'].hex, '#e0e7ff');
  });

  test('anchors 依序記錄 dark/medium/light，detectedLevel 為 null', () => {
    const result = generateColorScale('#0f172a', '#6366f1', '#e0e7ff');
    assert.deepEqual(result.anchors, ['#0f172a', '#6366f1', '#e0e7ff']);
    assert.equal(result.detectedLevel, null);
  });
});

describe('CLI 入口（3 色模式）', () => {
  test('合法 3 色輸入，輸出九色階 JSON，exit code 0', () => {
    const proc = runCli(JSON.stringify({ colors: ['#0f172a', '#6366f1', '#e0e7ff'] }));
    assert.equal(proc.status, 0);
    const result = JSON.parse(proc.stdout);
    assert.equal(Object.keys(result.colorScale).length, 9);
  });
});

describe('CLI 入口（2 色模式）', () => {
  test('合法 2 色輸入，自動補中間色 500', () => {
    const proc = runCli(JSON.stringify({ colors: ['#FFCC00', '#00544A'] }));
    assert.equal(proc.status, 0);
    const result = JSON.parse(proc.stdout);
    // 2 色輸入會自動計算出中間色，anchors 記錄的是 [dark, medium, light] 三色
    assert.equal(result.anchors.length, 3);
    assert.match(result.colorScale['500'].hex, /^#[0-9a-f]{6}$/);
  });

  test('两色順序反過來輸入，仍依感知亮度自動排序深淺', () => {
    const asc = runCli(JSON.stringify({ colors: ['#FFCC00', '#00544A'] }));
    const desc = runCli(JSON.stringify({ colors: ['#00544A', '#FFCC00'] }));
    assert.deepEqual(JSON.parse(asc.stdout), JSON.parse(desc.stdout));
  });
});

describe('CLI 入口（錯誤處理）', () => {
  test('stdin 非合法 JSON，exit 1 並輸出錯誤訊息', () => {
    const proc = runCli('not json');
    assert.equal(proc.status, 1);
    assert.match(proc.stderr, /stdin is not valid JSON/);
  });

  test('缺少 colors 欄位，exit 1', () => {
    const proc = runCli(JSON.stringify({}));
    assert.equal(proc.status, 1);
    assert.match(proc.stderr, /Missing or invalid field "colors"/);
  });

  test('colors 非陣列，exit 1', () => {
    const proc = runCli(JSON.stringify({ colors: '#000000' }));
    assert.equal(proc.status, 1);
    assert.match(proc.stderr, /Missing or invalid field "colors"/);
  });

  test('colors 只有 1 個顏色，exit 1', () => {
    const proc = runCli(JSON.stringify({ colors: ['#000000'] }));
    assert.equal(proc.status, 1);
    assert.match(proc.stderr, /must contain 2 or 3 colors, got 1/);
  });

  test('colors 有 4 個顏色，exit 1', () => {
    const proc = runCli(JSON.stringify({ colors: ['#000', '#111', '#222', '#333'] }));
    assert.equal(proc.status, 1);
    assert.match(proc.stderr, /must contain 2 or 3 colors, got 4/);
  });

  test('colors 內含無效 HEX，exit 1 並回報原始錯誤訊息', () => {
    const proc = runCli(JSON.stringify({ colors: ['#000000', 'not-a-color'] }));
    assert.equal(proc.status, 1);
    assert.match(proc.stderr, /Invalid HEX color/);
  });
});
