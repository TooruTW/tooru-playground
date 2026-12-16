/**
 * contract.unit.test.js
 *
 * Verifies the DECLARED contract in SKILL.md / SKILL-DETAIL.md against the
 * ACTUAL behaviour of the three route scripts (color-scale.js,
 * color-scale-hsl.js, color-scale-OKLCH.js). One test (or small group) per
 * contract clause.
 *
 * Rule: when declared contract and actual behaviour disagree, the test
 * asserts the ACTUAL behaviour, with a `// CONTRACT-DRIFT:` comment
 * directly above stating what SKILL.md/SKILL-DETAIL.md promises versus
 * what the code does.
 *
 * Execute: node --test .github/skills/color-scale/tests/*.test.js
 */

import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

import { parseHex, generateColorScale } from '../color-scale.js';
import { generateScale as generateScaleOklch } from '../color-scale-OKLCH.js';
import { generateScale as generateScaleHsl, buildRamp } from '../color-scale-hsl.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const RGB_SCRIPT = path.join(__dirname, '..', 'color-scale.js');
const HSL_SCRIPT = path.join(__dirname, '..', 'color-scale-hsl.js');
const OKLCH_SCRIPT = path.join(__dirname, '..', 'color-scale-OKLCH.js');

function runRgbCli(stdinPayload) {
  return spawnSync(process.execPath, [RGB_SCRIPT], { input: stdinPayload, encoding: 'utf8' });
}
function runHslCli(args) {
  return spawnSync(process.execPath, [HSL_SCRIPT, ...args], { encoding: 'utf8' });
}
function runOklchCli(args) {
  return spawnSync(process.execPath, [OKLCH_SCRIPT, ...args], { encoding: 'utf8' });
}

// ─────────────────────────────────────────────────────────────────────────
// 輸入契約 — colors: #RRGGBB 或 #rgb（SKILL.md line 26 / SKILL-DETAIL line 65）
// ─────────────────────────────────────────────────────────────────────────

describe('Contract: colors HEX accepts #RRGGBB or #rgb short form', () => {
  test('RGB route (color-scale.js): #rgb short form expands correctly for 2-color input', () => {
    const proc = runRgbCli(JSON.stringify({ colors: ['#000', '#fff'] }));
    assert.equal(proc.status, 0);
    const result = JSON.parse(proc.stdout);
    assert.equal(result.colorScale['900'].hex, '#000000');
    assert.equal(result.colorScale['100'].hex, '#ffffff');
  });

  test('RGB route (color-scale.js): #rgb short form works for 3-color input', () => {
    const proc = runRgbCli(JSON.stringify({ colors: ['#f00', '#0f0', '#00f'] }));
    assert.equal(proc.status, 0);
    const result = JSON.parse(proc.stdout);
    // #00f (blue) is darkest by perceived luminance, #0f0 (green) is lightest
    assert.equal(result.colorScale['900'].hex, '#0000ff');
    assert.equal(result.colorScale['100'].hex, '#00ff00');
  });

  test('RGB route pure function parseHex() expands #rgb to full RGB triplet', () => {
    assert.deepEqual(parseHex('#0f0'), [0, 255, 0]);
  });

  // Fixed: OKLCH route now expands #rgb to #rrggbb before validating,
  // exactly like color-scale.js's RGB route already did.
  test('OKLCH route (color-scale-OKLCH.js) accepts #rgb short form, expanding before validating', () => {
    const proc = runOklchCli(['#888']);
    assert.equal(proc.status, 0);
    const result = JSON.parse(proc.stdout);
    assert.equal(result.colorScale['500'].hex, '#888888');
  });

  // Fixed: HSL route now expands #rgb to #rrggbb before validating too.
  // Note hexToHsl() itself (tests/color-scale-hsl.unit.test.js line 99) still
  // rejects 3-digit input when called directly — the expansion is applied
  // one level up, in buildRamp(), so that pinned pure-function test keeps
  // holding unchanged.
  test('HSL route (color-scale-hsl.js) accepts #rgb short form, expanding before validating', () => {
    const proc = runHslCli(['#0f0', '--kind', 'locked']);
    assert.equal(proc.status, 0);
    const result = JSON.parse(proc.stdout);
    assert.equal(result.colorScale['500'].hex, '#00ff00');
  });
});

// ─────────────────────────────────────────────────────────────────────────
// 輸入契約 — colors: 順序無關，自動排序深淺
// ─────────────────────────────────────────────────────────────────────────

describe('Contract: colors order-independence, auto-sort by lightness', () => {
  test('RGB route: 3-color input in any order produces the same scale (dark→light auto-sorted)', () => {
    const a = runRgbCli(JSON.stringify({ colors: ['#0f172a', '#6366f1', '#e0e7ff'] }));
    const b = runRgbCli(JSON.stringify({ colors: ['#e0e7ff', '#0f172a', '#6366f1'] }));
    const c = runRgbCli(JSON.stringify({ colors: ['#6366f1', '#e0e7ff', '#0f172a'] }));
    assert.equal(a.status, 0);
    assert.deepEqual(JSON.parse(a.stdout), JSON.parse(b.stdout));
    assert.deepEqual(JSON.parse(a.stdout), JSON.parse(c.stdout));
  });

  // OKLCH and HSL routes take exactly one anchor color, so "order independence"
  // among multiple colors is vacuously true for them — there's nothing to
  // reorder. Not meaningfully testable beyond this; see report.
});

// ─────────────────────────────────────────────────────────────────────────
// 輸入契約 — kind: enum(locked / rotating), optional, HSL only, default locked
// ─────────────────────────────────────────────────────────────────────────

describe('Contract: kind enum (HSL route only)', () => {
  test('kind="locked" is a valid value (pure function)', () => {
    const result = generateScaleHsl('#167E66', 'locked');
    assert.equal(result.kind, 'locked');
  });

  test('kind="rotating" is a valid value (pure function)', () => {
    const result = generateScaleHsl('#F0881F', 'rotating');
    assert.equal(result.kind, 'rotating');
  });

  test('invalid kind value throws via buildRamp()', () => {
    assert.throws(() => buildRamp('#167E66', 'invalid-kind'), /未知的 ramp 類型/);
  });

  test('invalid kind value: CLI exit 1', () => {
    const proc = runHslCli(['#167E66', '--kind', 'invalid-kind']);
    assert.equal(proc.status, 1);
    assert.match(proc.stderr, /未知的 ramp 類型/);
  });

  test('kind omitted defaults to "locked" (pure function, matches SKILL.md "預設 locked")', () => {
    const withDefault = generateScaleHsl('#167E66');
    assert.equal(withDefault.kind, 'locked');
  });

  test('kind omitted defaults to "locked" (CLI)', () => {
    const proc = runHslCli(['#167E66']);
    assert.equal(proc.status, 0);
    assert.equal(JSON.parse(proc.stdout).kind, 'locked');
  });
});

// ─────────────────────────────────────────────────────────────────────────
// outputFormat — NOT part of the contract. SKILL.md's promise and
// SKILL-DETAIL.md's matching cssVariables output were removed as a false
// promise (no route ever implemented json/css/tailwind output). These tests
// now just pin the actual pass-through behaviour: the field is unread by
// any route script and has no effect, positive or negative.
// ─────────────────────────────────────────────────────────────────────────

describe('Behaviour: outputFormat has no effect (not a documented field)', () => {
  test('RGB route: outputFormat="json" is a no-op (baseline, still JSON)', () => {
    const proc = runRgbCli(JSON.stringify({ colors: ['#000000', '#ffffff'], outputFormat: 'json' }));
    assert.equal(proc.status, 0);
    const result = JSON.parse(proc.stdout);
    assert.ok(result.colorScale);
  });

  test('RGB route: outputFormat="css" is silently ignored, output is still plain JSON, not CSS', () => {
    const proc = runRgbCli(JSON.stringify({ colors: ['#000000', '#ffffff'], outputFormat: 'css' }));
    assert.equal(proc.status, 0);
    // Output parses as JSON (would throw if it were actual CSS text).
    const result = JSON.parse(proc.stdout);
    assert.ok(result.colorScale);
    assert.ok(!proc.stdout.includes('--color-'), 'no CSS custom property was emitted');
  });

  test('RGB route: outputFormat="tailwind" is silently ignored, output is still plain JSON', () => {
    const proc = runRgbCli(JSON.stringify({ colors: ['#000000', '#ffffff'], outputFormat: 'tailwind' }));
    assert.equal(proc.status, 0);
    const result = JSON.parse(proc.stdout);
    assert.ok(result.colorScale);
  });

  test('RGB route: an invalid outputFormat value does not raise any error either (no enum validation exists)', () => {
    const proc = runRgbCli(JSON.stringify({ colors: ['#000000', '#ffffff'], outputFormat: 'not-a-real-format' }));
    assert.equal(proc.status, 0);
  });

  test('HSL route: --outputFormat flag is silently ignored (unrecognized CLI flag, not wired to anything)', () => {
    const proc = runHslCli(['#167E66', '--outputFormat', 'css']);
    assert.equal(proc.status, 0);
    const result = JSON.parse(proc.stdout);
    assert.ok(result.colorScale);
    assert.ok(!proc.stdout.includes('--color-'), 'no CSS custom property was emitted');
  });

  test('OKLCH route: --outputFormat flag is silently ignored (unrecognized CLI flag, not wired to anything)', () => {
    const proc = runOklchCli(['#3366FF', '--outputFormat', 'tailwind']);
    assert.equal(proc.status, 0);
    const result = JSON.parse(proc.stdout);
    assert.ok(result.colorScale);
  });
});

// ─────────────────────────────────────────────────────────────────────────
// 路由規則 — 1 色 / 2-3 色
// ─────────────────────────────────────────────────────────────────────────

describe('Contract: 1-color / 2-3-color routing rules', () => {
  test('RGB route (color-scale.js): accepts exactly 2 or 3 colors, exactly as documented', () => {
    const two = runRgbCli(JSON.stringify({ colors: ['#000000', '#ffffff'] }));
    const three = runRgbCli(JSON.stringify({ colors: ['#000000', '#808080', '#ffffff'] }));
    assert.equal(two.status, 0);
    assert.equal(three.status, 0);
  });

  test('OKLCH route (color-scale-OKLCH.js): the CLI entry takes a single positional HEX argument', () => {
    const proc = runOklchCli(['#3366FF']);
    assert.equal(proc.status, 0);
    assert.equal(JSON.parse(proc.stdout).anchors.length, 1);
  });

  test('HSL route (color-scale-hsl.js): the CLI entry takes a single positional HEX argument', () => {
    const proc = runHslCli(['#167E66']);
    assert.equal(proc.status, 0);
    assert.equal(JSON.parse(proc.stdout).anchors.length, 1);
  });

  // Neither SKILL.md nor SKILL-DETAIL.md states what happens if a caller
  // mistakenly passes more than one HEX to the single-anchor routes. Actual
  // behaviour: `args.find(a => !a.startsWith('--'))` picks only the FIRST
  // non-flag argv token; any extra positional HEX values are silently
  // dropped, no error. Documenting actual behaviour, not asserting it is a
  // documented promise.
  test('HSL route CLI: a second stray positional HEX argument is silently ignored, not an error', () => {
    const proc = runHslCli(['#167E66', '#F0881F', '--kind', 'locked']);
    assert.equal(proc.status, 0);
    assert.deepEqual(JSON.parse(proc.stdout).anchors, ['#167e66']);
  });
});

// ─────────────────────────────────────────────────────────────────────────
// 輸出契約 — 三種路由輸出同構 JSON，缺值填 null（SKILL.md line 21 /
// SKILL-DETAIL.md line 72, 95）
// ─────────────────────────────────────────────────────────────────────────

describe('Contract: the three routes return isomorphic JSON with null-filled missing fields', () => {
  test('all three routes share the anchors / detectedLevel / colorScale top-level keys', () => {
    const rgb = generateColorScale('#0f172a', '#6366f1', '#e0e7ff');
    const oklch = generateScaleOklch('#3366FF');
    const hsl = generateScaleHsl('#167E66', 'locked');

    for (const result of [rgb, oklch, hsl]) {
      assert.ok('anchors' in result);
      assert.ok('detectedLevel' in result);
      assert.ok('colorScale' in result);
    }
  });

  test('all three routes null-fill detectedLevel when not computed (RGB and HSL routes)', () => {
    const rgb = generateColorScale('#0f172a', '#6366f1', '#e0e7ff');
    const hsl = generateScaleHsl('#167E66', 'locked');
    assert.equal(rgb.detectedLevel, null);
    assert.equal(hsl.detectedLevel, null);
    // OKLCH route actually computes a real detectedLevel (documented, honoured).
    const oklch = generateScaleOklch('#3366FF');
    assert.equal(typeof oklch.detectedLevel, 'number');
  });

  // CONTRACT-DRIFT: SKILL.md line 21「三種路由輸出同構 JSON，缺值填 null」與
  // SKILL-DETAIL.md line 72「兩個 script 共用相同結構，缺值填 null」（該句其實
  // 只涵蓋 OKLCH／RGB 兩支，未提及 HSL）共同給人「三支路由的頂層欄位一致」的
  // 印象。實際上 HSL 路由的輸出多出一個頂層 `kind` 欄位，RGB／OKLCH 路由完全
  // 沒有這個 key（不是 null，是整個欄位不存在）。
  test('HSL route has an extra top-level "kind" key that RGB and OKLCH routes lack entirely (not null-filled)', () => {
    const rgb = generateColorScale('#0f172a', '#6366f1', '#e0e7ff');
    const oklch = generateScaleOklch('#3366FF');
    const hsl = generateScaleHsl('#167E66', 'locked');

    assert.equal('kind' in hsl, true);
    assert.equal('kind' in rgb, false);
    assert.equal('kind' in oklch, false);
  });

  // Fixed: RGB／OKLCH stop objects now null-fill `hsl` instead of omitting it,
  // matching SKILL.md's explicit "缺值填 null" contract and its acceptance
  // criterion ("缺值欄位是否明確填 null 而非省略欄位"). `entry.hsl ?? fallback`
  // now behaves the same across all three routes.
  test('all three routes null-fill "hsl" on stop objects instead of omitting it', () => {
    const rgb = generateColorScale('#0f172a', '#6366f1', '#e0e7ff');
    const oklch = generateScaleOklch('#3366FF');
    const hsl = generateScaleHsl('#167E66', 'locked');

    assert.equal(rgb.colorScale['500'].hsl, null);
    assert.equal(oklch.colorScale['500'].hsl, null);
    assert.equal(typeof hsl.colorScale['500'].hsl, 'string');

    // hex / oklch / rgb / hsl are the four keys shared across all routes.
    for (const result of [rgb, oklch, hsl]) {
      const stop = Object.values(result.colorScale)[0];
      assert.ok('hex' in stop);
      assert.ok('oklch' in stop);
      assert.ok('rgb' in stop);
      assert.ok('hsl' in stop);
    }
  });

  // Fixed: SKILL-DETAIL.md's Interface > Outputs block was rewritten to
  // describe the real shape ({anchors, detectedLevel, colorScale[, kind]}),
  // matching the file's own "輸出結構" section further down instead of
  // contradicting it. This now pins that the real output still matches the
  // corrected contract and never grows the old promised-but-nonexistent
  // scale/scaleArray/cssVariables/metadata keys.
  test('actual output matches the corrected Interface contract and never contains scale/scaleArray/cssVariables/metadata', () => {
    const rgb = generateColorScale('#0f172a', '#6366f1', '#e0e7ff');
    const oklch = generateScaleOklch('#3366FF');
    const hsl = generateScaleHsl('#167E66', 'locked');

    for (const result of [rgb, oklch, hsl]) {
      assert.equal('scale' in result, false);
      assert.equal('scaleArray' in result, false);
      assert.equal('cssVariables' in result, false);
      assert.equal('metadata' in result, false);
    }
  });
});

// ─────────────────────────────────────────────────────────────────────────
// SKILL.md line 22 / SKILL-DETAIL.md line 241 caveat — 錨點亮度不在 400-600
// 時 OKLCH 路由會產生倒轉色階
// ─────────────────────────────────────────────────────────────────────────

describe('Contract: OKLCH route caveat — anchor lightness outside 400-600 inverts the scale', () => {
  test('CLI blocks out-of-range anchors with exit 1 (the documented guard)', () => {
    const tooLight = runOklchCli(['#FFFFFF']);
    const tooDark = runOklchCli(['#000000']);
    assert.equal(tooLight.status, 1);
    assert.equal(tooDark.status, 1);
    assert.match(tooLight.stderr, /超出可接受範圍（400–600）/);
    assert.match(tooDark.stderr, /超出可接受範圍（400–600）/);
  });

  // The documented caveat is about the OKLCH route's underlying algorithm,
  // not just the CLI. SKILL-DETAIL.md line 241 explicitly calls the 400-600
  // check a "CLI guard" ("CLI 的 400-600 guard 即為此存在"), implying the
  // guard is a CLI-only safety net and the exported generateScale() function
  // itself has no such protection. Confirmed: generateScale() is called
  // directly here (bypassing the CLI's VALID_LEVELS check) with an anchor
  // whose detected level is 100 (far outside 400-600), and the resulting
  // OKLCH L values are genuinely non-monotonic across the 900→100 stops —
  // i.e. the scale really is inverted, exactly as documented.
  //
  // This confirms the documented caveat is ACCURATE: it correctly describes
  // real underlying behaviour of the algorithm, and correctly scopes the
  // 400-600 check as a CLI-level guard rather than a property of
  // generateScale() itself.
  test('generateScale() called directly (bypassing the CLI guard) with an out-of-range anchor produces a non-monotonic (inverted) L progression', () => {
    // #FDFDF0 has a very high OKLCH lightness (detectedLevel 100, far outside 400-600).
    const result = generateScaleOklch('#FDFDF0');
    assert.equal(result.detectedLevel, 100);

    const stops = [900, 800, 700, 600, 500, 400, 300, 200, 100];
    const lightnesses = stops.map((s) => {
      const match = result.colorScale[String(s)].oklch.match(/oklch\(([^ ]+)/);
      return parseFloat(match[1]);
    });

    // Expected (non-inverted) behaviour would be strictly increasing L from
    // 900 (darkest) to 100 (lightest). Assert it is NOT monotonic — the 500
    // stop (anchor L ~0.99) is lighter than both its neighbours 600 (~0.49)
    // and, contrary to a smooth ramp, even close to 400 (~0.70), breaking
    // the expected dark→light ordering. This is the "倒轉色階" (inverted
    // scale) the documentation warns about.
    let isMonotonicIncreasing = true;
    for (let i = 1; i < lightnesses.length; i++) {
      if (!(lightnesses[i] > lightnesses[i - 1])) {
        isMonotonicIncreasing = false;
        break;
      }
    }
    assert.equal(isMonotonicIncreasing, false, 'expected the out-of-range anchor to produce an inverted (non-monotonic) scale, as documented');

    // Concretely: 500 (the anchor itself) ends up lighter than 400, which
    // should be MORE toward the light end than 500 — an inversion.
    assert.ok(lightnesses[stops.indexOf(500)] > lightnesses[stops.indexOf(400)]);
  });
});
