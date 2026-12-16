'use strict';

// ── HEX 解析 ──────────────────────────────────────────────────────────────────

/**
 * 將 HEX 字串解析為 [r, g, b] 陣列。
 * 支援 #rrggbb 與 #rgb 兩種格式。
 * @param {string} hex
 * @returns {[number, number, number]}
 */
function parseHex(hex) {
  if (typeof hex !== 'string') {
    throw new Error(`Invalid color: expected a string, got ${typeof hex}`);
  }

  const full = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i;
  const short = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i;

  let m = hex.match(full);
  if (m) {
    return [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)];
  }

  m = hex.match(short);
  if (m) {
    return [
      parseInt(m[1] + m[1], 16),
      parseInt(m[2] + m[2], 16),
      parseInt(m[3] + m[3], 16),
    ];
  }

  throw new Error(`Invalid HEX color: "${hex}". Expected #rrggbb or #rgb format.`);
}

// ── 插值工具 ──────────────────────────────────────────────────────────────────

/**
 * 線性插值，對單一數值。
 * @param {number} a  起點
 * @param {number} b  終點
 * @param {number} t  0..1
 * @returns {number}
 */
function lerp(a, b, t) {
  return a + (b - a) * t;
}

/**
 * RGB 三分量各自 lerp，回傳整數 [r, g, b]。
 * @param {[number,number,number]} colorA
 * @param {[number,number,number]} colorB
 * @param {number} t  0..1
 * @returns {[number, number, number]}
 */
function lerpRgb(colorA, colorB, t) {
  return [
    Math.round(lerp(colorA[0], colorB[0], t)),
    Math.round(lerp(colorA[1], colorB[1], t)),
    Math.round(lerp(colorA[2], colorB[2], t)),
  ];
}

// ── RGB → HEX ─────────────────────────────────────────────────────────────────

/**
 * 將 [r, g, b] 轉為 #rrggbb 字串。
 * @param {[number,number,number]} rgb
 * @returns {string}
 */
function rgbToHex(rgb) {
  return '#' + rgb.map((c) => c.toString(16).padStart(2, '0')).join('');
}

// ── 感知亮度 ──────────────────────────────────────────────────────────────────

/**
 * 計算感知亮度 (Perceived Luminance)。
 * Y = 0.299R + 0.587G + 0.114B，回傳 0..1 的數值，越大代表越亮。
 * @param {[number,number,number]} rgb
 * @returns {number}
 */
function perceivedLuminance([r, g, b]) {
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

// ── 色階生成 ──────────────────────────────────────────────────────────────────

/**
 * 根據三個錨點顏色產生九色階。
 * dark / medium / light 必須已按亮度由深到淺排序。
 *
 * @param {string} dark    對應 stop 900（最深）
 * @param {string} medium  對應 stop 500（中間）
 * @param {string} light   對應 stop 100（最淺）
 * @returns {{ anchors: object, colorScale: object }}
 */
function generateColorScale(dark, medium, light) {
  const rgbDark   = parseHex(dark);
  const rgbMedium = parseHex(medium);
  const rgbLight  = parseHex(light);

  const colorScale = {};

  // 線段 A：900 → 500（dark → medium），共 5 個點，步數 4
  // t = 0/4, 1/4, 2/4, 3/4, 4/4
  const stopsA = [900, 800, 700, 600, 500];
  for (let i = 0; i < stopsA.length; i++) {
    const t   = i / 4;
    const rgb = lerpRgb(rgbDark, rgbMedium, t);
    colorScale[String(stopsA[i])] = {
      hex: rgbToHex(rgb),
      oklch: null,
      rgb,
      hsl: null,
    };
  }

  // 線段 B：500 → 100（medium → light），共 5 個點，步數 4
  // t = 0/4, 1/4, 2/4, 3/4, 4/4
  // 500 已在線段 A 計算，跳過 t=0 避免重複
  const stopsB = [400, 300, 200, 100];
  for (let i = 0; i < stopsB.length; i++) {
    const t   = (i + 1) / 4;
    const rgb = lerpRgb(rgbMedium, rgbLight, t);
    colorScale[String(stopsB[i])] = {
      hex: rgbToHex(rgb),
      oklch: null,
      rgb,
      hsl: null,
    };
  }

  return {
    anchors: [dark, medium, light],
    detectedLevel: null,
    colorScale,
  };
}

// ── CLI 入口 ──────────────────────────────────────────────────────────────────

function main() {
  let raw = '';

  process.stdin.setEncoding('utf8');

  process.stdin.on('data', (chunk) => {
    raw += chunk;
  });

  process.stdin.on('end', () => {
    let input;

    // 2.1 JSON 解析
    try {
      input = JSON.parse(raw);
    } catch {
      process.stderr.write('Error: stdin is not valid JSON.\n');
      process.exit(1);
    }

    // 2.2 必要欄位檢查
    if (!Array.isArray(input.colors)) {
      process.stderr.write(
        'Error: Missing or invalid field "colors".\n' +
        'Expected: { "colors": ["#hex", "#hex"] } or { "colors": ["#hex", "#hex", "#hex"] }\n'
      );
      process.exit(1);
    }
    if (input.colors.length < 2 || input.colors.length > 3) {
      process.stderr.write(
        `Error: "colors" must contain 2 or 3 colors, got ${input.colors.length}.\n`
      );
      process.exit(1);
    }

    // 2.3 HEX 格式驗證 + 感知亮度排序（暗→中→亮）
    // 2 色模式：自動計算中間色（500 = 暗/亮 的 RGB 中點）
    let result;
    try {
      const parsed = input.colors.map((hex) => ({ hex, rgb: parseHex(hex) }));
      parsed.sort((a, b) => perceivedLuminance(a.rgb) - perceivedLuminance(b.rgb));
      let dark, medium, light;
      if (parsed.length === 2) {
        dark  = parsed[0].hex;
        light = parsed[1].hex;
        const midRgb = lerpRgb(parsed[0].rgb, parsed[1].rgb, 0.5);
        medium = rgbToHex(midRgb);
      } else {
        [dark, medium, light] = parsed.map((c) => c.hex);
      }
      result = generateColorScale(dark, medium, light);
    } catch (err) {
      process.stderr.write(`Error: ${err.message}\n`);
      process.exit(1);
    }

    process.stdout.write(JSON.stringify(result, null, 2) + '\n');
  });
}

const isMain = typeof process !== 'undefined' && process.argv[1] && process.argv[1].endsWith('color-scale.js');

if (isMain) {
  main();
}

export {
  parseHex,
  lerp,
  lerpRgb,
  rgbToHex,
  perceivedLuminance,
  generateColorScale,
  main,
};
