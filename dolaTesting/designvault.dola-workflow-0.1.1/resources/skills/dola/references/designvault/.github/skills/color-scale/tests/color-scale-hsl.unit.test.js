/**
 * color-scale-hsl.js 單元測試 + 設計稿契約測試
 * 執行：node --test .github/skills/color-scale/tests/*.test.js
 */

import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

import {
  buildRamp,
  generateScale,
  hexToHsl,
  hslToHex,
  perceivedLuminance,
  RAMP_KINDS,
  EXTRAPOLATED_STOPS,
} from "../color-scale-hsl.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SCRIPT_PATH = path.join(__dirname, "..", "color-scale-hsl.js");
const SPEC = JSON.parse(readFileSync(path.join(__dirname, "..", "design-spec.json"), "utf8"));

const runCli = (args) =>
  spawnSync(process.execPath, [SCRIPT_PATH, ...args], { encoding: "utf8" });

const toRgb = (hex) => {
  const c = hex.replace("#", "");
  return [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16)];
};
const rgbDistance = (a, b) => {
  const [r1, g1, b1] = toRgb(a);
  const [r2, g2, b2] = toRgb(b);
  return Math.sqrt((r1 - r2) ** 2 + (g1 - g2) ** 2 + (b1 - b2) ** 2);
};

describe("設計稿契約（design-spec.json）", () => {
  for (const [rampName, spec] of Object.entries(SPEC.ramps)) {
    test(`${rampName}（${spec.kind}）每一階都在容差 ${spec.tolerance} 內`, () => {
      const ramp = buildRamp(spec.anchor, spec.kind);
      for (const stop of spec.rampStops) {
        const d = rgbDistance(ramp[stop], spec.values[stop]);
        assert.ok(
          d <= spec.tolerance,
          `${rampName} 第 ${stop} 階：得到 ${ramp[stop]}、設計稿 ${spec.values[stop]}、距離 ${d.toFixed(1)} 超過容差 ${spec.tolerance}`
        );
      }
    });

    test(`${rampName} 的 neutralStops 不由 ramp 產生`, () => {
      // 800/900 若被列為中性階，代表設計稿在該處脫離主色相，
      // 由呼叫端（如 PrimeVue theme）自行填入，不該期待 ramp 能命中
      const ramp = buildRamp(spec.anchor, spec.kind);
      for (const stop of spec.neutralStops) {
        assert.equal(ramp[stop], undefined, `${stop} 階不應由 ${spec.kind} ramp 產生`);
      }
    });
  }

  test("rotating ramp 對 Color02 逐位元命中（容差 0）", () => {
    const spec = SPEC.ramps.color02;
    const ramp = buildRamp(spec.anchor, spec.kind);
    for (const stop of spec.rampStops) {
      assert.equal(ramp[stop], spec.values[stop].toLowerCase(), `第 ${stop} 階未逐位元命中`);
    }
  });
});

describe("hexToHsl / hslToHex", () => {
  test("互為逆運算", () => {
    for (const hex of ["#167e66", "#f0881f", "#4a6081", "#a9b5ae"]) {
      const { h, s, l } = hexToHsl(hex);
      assert.equal(hslToHex(h, s, l), hex);
    }
  });

  test("含 # 與不含 #、大小寫皆等價", () => {
    assert.deepEqual(hexToHsl("167E66"), hexToHsl("#167e66"));
  });

  test("灰階飽和度為 0", () => {
    assert.equal(hexToHsl("#808080").s, 0);
    assert.deepEqual(hexToHsl("#000000"), { h: 0, s: 0, l: 0 });
    assert.deepEqual(hexToHsl("#ffffff"), { h: 0, s: 0, l: 100 });
  });

  test("三個色相主導分支都正確", () => {
    assert.equal(Math.round(hexToHsl("#ff0000").h), 0);
    assert.equal(Math.round(hexToHsl("#00ff00").h), 120);
    assert.equal(Math.round(hexToHsl("#0000ff").h), 240);
    assert.equal(Math.round(hexToHsl("#ff00ff").h), 300);
  });

  test("非法 HEX 拋出錯誤", () => {
    assert.throws(() => hexToHsl("not-a-color"), /無效的 HEX 色碼/);
    assert.throws(() => hexToHsl("#fff"), /無效的 HEX 色碼/);
  });

  test("hslToHex 正規化色相、夾住 S/L", () => {
    assert.equal(hslToHex(370, 80, 50), hslToHex(10, 80, 50));
    assert.equal(hslToHex(-30, 80, 50), hslToHex(330, 80, 50));
    assert.match(hslToHex(120, 150, 200), /^#[0-9a-f]{6}$/);
    assert.match(hslToHex(120, -50, -20), /^#[0-9a-f]{6}$/);
  });

  test("飽和度 0 產生中性灰", () => {
    const hex = hslToHex(200, 0, 50);
    assert.equal(hex.slice(1, 3), hex.slice(3, 5));
    assert.equal(hex.slice(3, 5), hex.slice(5, 7));
  });
});

describe("perceivedLuminance", () => {
  test("黑為 0、白為 1，綠比藍亮", () => {
    assert.equal(perceivedLuminance("#000000"), 0);
    assert.equal(perceivedLuminance("#ffffff"), 1);
    assert.ok(perceivedLuminance("#00ff00") > perceivedLuminance("#0000ff"));
  });
});

describe("buildRamp", () => {
  test("未知 ramp 類型拋出錯誤", () => {
    assert.throws(() => buildRamp("#167E66", "nope"), /未知的 ramp 類型/);
  });

  test("500 階等於錨點本身（正規化為小寫）", () => {
    assert.equal(buildRamp("#167E66", "locked")[500], "#167e66");
    assert.equal(buildRamp("#F0881F", "rotating")[500], "#f0881f");
  });

  test("locked 型保持色相不變", () => {
    const ramp = buildRamp("#167E66", "locked");
    const anchorH = hexToHsl("#167E66").h;
    for (const stop of [300, 400, 600, 700]) {
      assert.ok(Math.abs(hexToHsl(ramp[stop]).h - anchorH) < 2, `${stop} 階色相偏移過大`);
    }
  });

  test("rotating 型色相單調暖移", () => {
    const ramp = buildRamp("#F0881F", "rotating");
    const hues = [100, 200, 300, 400, 500, 600, 700, 800].map((s) => hexToHsl(ramp[s]).h);
    for (let i = 1; i < hues.length; i++) {
      assert.ok(hues[i] < hues[i - 1], `第 ${i} 階色相未持續暖移`);
    }
  });

  test("色階依感知亮度單調遞減", () => {
    const anchors = [
      ["#167E66", "locked"], ["#44A48F", "locked"], ["#3F5148", "locked"],
      ["#F0881F", "rotating"], ["#0E5040", "rotating"], ["#297766", "rotating"],
      ["#4A6081", "rotating"], ["#A9B5AE", "rotating"], ["#E07A5F", "rotating"],
    ];
    for (const [hex, kind] of anchors) {
      const ramp = buildRamp(hex, kind);
      const stops = Object.keys(ramp).map(Number).sort((a, b) => a - b);
      for (let i = 1; i < stops.length; i++) {
        assert.ok(
          perceivedLuminance(ramp[stops[i]]) < perceivedLuminance(ramp[stops[i - 1]]),
          `${hex}(${kind}) 的 ${stops[i]} 階不比 ${stops[i - 1]} 階暗`
        );
      }
    }
  });

  test("錨點比 darkEndL 更暗時，深端仍更暗（自適應端點）", () => {
    // #0E5040 的 L=18.4 < rotating 的 darkEndL(27.8)；不夾端點會整條倒轉
    assert.ok(hexToHsl("#0E5040").l < RAMP_KINDS.rotating.darkEndL);
    const ramp = buildRamp("#0E5040", "rotating");
    for (const [prev, curr] of [[500, 600], [600, 700], [700, 800], [800, 900]]) {
      assert.ok(perceivedLuminance(ramp[curr]) < perceivedLuminance(ramp[prev]));
    }
  });

  test("50 / 950 為設計稿未定義的外推階", () => {
    assert.deepEqual(EXTRAPOLATED_STOPS, [50, 950]);
  });
});

describe("generateScale 輸出結構", () => {
  test("與另兩支同構：缺值填 null", () => {
    const result = generateScale("#167E66", "locked");
    assert.deepEqual(result.anchors, ["#167e66"]);
    assert.equal(result.kind, "locked");
    assert.equal(result.detectedLevel, null);
    for (const entry of Object.values(result.colorScale)) {
      assert.match(entry.hex, /^#[0-9a-f]{6}$/);
      assert.match(entry.hsl, /^hsl\(/);
      assert.equal(entry.oklch, null);
      assert.equal(entry.rgb, null);
    }
  });

  test("預設 kind 為 locked", () => {
    assert.deepEqual(generateScale("#167E66"), generateScale("#167E66", "locked"));
  });

  test("錨點缺 # 前綴時自動補上並轉小寫", () => {
    assert.deepEqual(generateScale("167E66").anchors, ["#167e66"]);
  });
});

describe("CLI 入口", () => {
  test("合法輸入 exit 0 並輸出 JSON", () => {
    const proc = runCli(["#167E66", "--kind", "locked"]);
    assert.equal(proc.status, 0);
    assert.equal(Object.keys(JSON.parse(proc.stdout).colorScale).length, 8);
  });

  test("rotating 模式輸出 11 階", () => {
    const proc = runCli(["#F0881F", "--kind", "rotating"]);
    assert.equal(proc.status, 0);
    assert.equal(Object.keys(JSON.parse(proc.stdout).colorScale).length, 11);
  });

  test("未提供 --kind 時預設 locked", () => {
    const proc = runCli(["#167E66"]);
    assert.equal(proc.status, 0);
    assert.equal(JSON.parse(proc.stdout).kind, "locked");
  });

  test("未提供色碼 exit 1 並顯示用法", () => {
    const proc = runCli([]);
    assert.equal(proc.status, 1);
    assert.match(proc.stderr, /用法：node color-scale-hsl\.js/);
  });

  test("未知 kind exit 1", () => {
    const proc = runCli(["#167E66", "--kind", "nope"]);
    assert.equal(proc.status, 1);
    assert.match(proc.stderr, /未知的 ramp 類型/);
  });

  test("非法 HEX exit 1", () => {
    const proc = runCli(["not-a-color"]);
    assert.equal(proc.status, 1);
    assert.match(proc.stderr, /無效的 HEX 色碼/);
  });
});
