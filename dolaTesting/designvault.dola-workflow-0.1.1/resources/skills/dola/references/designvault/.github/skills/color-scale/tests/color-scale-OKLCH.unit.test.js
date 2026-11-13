/**
 * color-scale-OKLCH.js 單元測試（OKLCH 路由，1 色模式）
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
  generateScale,
  detectLevel,
  hexToLinearSRGB,
  oklchToHex,
} from '../color-scale-OKLCH.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SCRIPT_PATH = path.join(__dirname, '..', 'color-scale-OKLCH.js');

function runCli(args) {
  return spawnSync(process.execPath, [SCRIPT_PATH, ...args], { encoding: 'utf8' });
}

describe('hexToLinearSRGB', () => {
  test('含 # 前綴的 6 碼 HEX 正確解碼', () => {
    const lin = hexToLinearSRGB('#3366FF');
    assert.ok(lin.r >= 0 && lin.r <= 1);
    assert.ok(lin.g >= 0 && lin.g <= 1);
    assert.ok(lin.b >= 0 && lin.b <= 1);
  });

  test('不含 # 前綴的 6 碼 HEX 也能解碼', () => {
    const withHash = hexToLinearSRGB('#3366FF');
    const withoutHash = hexToLinearSRGB('3366FF');
    assert.deepEqual(withoutHash, withHash);
  });

  test('全黑 HEX 解碼為 0', () => {
    const lin = hexToLinearSRGB('#000000');
    assert.equal(lin.r, 0);
    assert.equal(lin.g, 0);
    assert.equal(lin.b, 0);
  });

  test('全白 HEX 解碼為 1', () => {
    const lin = hexToLinearSRGB('#FFFFFF');
    assert.equal(lin.r, 1);
    assert.equal(lin.g, 1);
    assert.equal(lin.b, 1);
  });

  test('非法格式拋出錯誤', () => {
    assert.throws(() => hexToLinearSRGB('not-a-color'), /無效的 HEX 色碼/);
  });

  test('長度不足 6 碼拋出錯誤', () => {
    assert.throws(() => hexToLinearSRGB('#fff'), /無效的 HEX 色碼/);
  });
});

describe('detectLevel', () => {
  test('L=0.944 對應到 100', () => {
    assert.equal(detectLevel(0.944), 100);
  });

  test('L=0.279 對應到 900', () => {
    assert.equal(detectLevel(0.279), 900);
  });

  test('L=0.554（中間參考值）對應到 500', () => {
    assert.equal(detectLevel(0.554), 500);
  });

  test('超出範圍的極端值仍回傳最接近的階', () => {
    assert.equal(detectLevel(-1), 900);
    assert.equal(detectLevel(2), 100);
  });
});

describe('oklchToHex', () => {
  test('回傳合法 6 碼大寫 HEX 格式', () => {
    const hex = oklchToHex(0.573, 0.234, 265.3);
    assert.match(hex, /^#[0-9A-F]{6}$/);
  });

  test('超出 sRGB 色域時 clamp 到 0–255 而非產生非法字元', () => {
    const hex = oklchToHex(0.9, 5, 30);
    assert.match(hex, /^#[0-9A-F]{6}$/);
  });

  test('C=0 時為中性灰階（R=G=B）', () => {
    const hex = oklchToHex(0.5, 0, 0);
    const r = hex.slice(1, 3);
    const g = hex.slice(3, 5);
    const b = hex.slice(5, 7);
    assert.equal(r, g);
    assert.equal(g, b);
  });
});

describe('generateScale', () => {
  test('產出九個 stop，500 為輸入色本身', () => {
    const result = generateScale('#3366FF');
    assert.equal(Object.keys(result.colorScale).length, 9);
    assert.equal(result.colorScale['500'].hex, '#3366FF');
  });

  test('每個 stop 皆含 hex 與 oklch 字串，rgb 為 null', () => {
    const result = generateScale('#3366FF');
    for (const stop of Object.keys(result.colorScale)) {
      const entry = result.colorScale[stop];
      assert.match(entry.hex, /^#[0-9A-F]{6}$/);
      assert.match(entry.oklch, /^oklch\(/);
      assert.equal(entry.rgb, null);
    }
  });

  test('anchors 正規化為大寫並補上 # 前綴', () => {
    const withHash = generateScale('#3366ff');
    const withoutHash = generateScale('3366ff');
    assert.deepEqual(withHash.anchors, ['#3366FF']);
    assert.deepEqual(withoutHash.anchors, ['#3366FF']);
  });

  test('detectedLevel 隨輸入亮度變化', () => {
    assert.equal(generateScale('#FFFFFF').detectedLevel, 100);
    assert.equal(generateScale('#000000').detectedLevel, 900);
  });
});

describe('CLI 入口', () => {
  test('合法中性亮度輸入，exit 0 並輸出九色階 JSON', () => {
    const proc = runCli(['#3366FF']);
    assert.equal(proc.status, 0);
    const result = JSON.parse(proc.stdout);
    assert.equal(Object.keys(result.colorScale).length, 9);
  });

  test('未提供參數，exit 1 並顯示用法', () => {
    const proc = runCli([]);
    assert.equal(proc.status, 1);
    assert.match(proc.stderr, /用法：node color-scale-OKLCH\.js/);
  });

  test('亮度超出 400–600 範圍（過亮），exit 1', () => {
    const proc = runCli(['#FFFFFF']);
    assert.equal(proc.status, 1);
    assert.match(proc.stderr, /超出可接受範圍（400–600）/);
  });

  test('亮度超出 400–600 範圍（過暗），exit 1', () => {
    const proc = runCli(['#000000']);
    assert.equal(proc.status, 1);
    assert.match(proc.stderr, /超出可接受範圍（400–600）/);
  });
});
