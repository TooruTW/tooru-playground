/**
 * color-scale-hsl.js
 * 依「設計稿反解出的 HSL 規律」從單一錨點展開 50–950 色階。
 *
 * 使用方式：
 *   node color-scale-hsl.js "#167E66" --kind locked
 *   node color-scale-hsl.js "#F0881F" --kind rotating
 *
 * 與另外兩支的分工：
 *   color-scale-OKLCH.js  1 色 → 感知均勻色階。適合沒有設計稿、要數學上均勻的場合。
 *   color-scale.js        2–3 錨點 → RGB 線性插值。適合設計師已給定深/中/淺三點。
 *   color-scale-hsl.js    1 色 → 依設計稿慣用手法展開。適合要對齊既有設計稿的專案。
 *
 * 為什麼需要第三種：前兩者都無法表達「色相隨明度位移」。設計稿常見的做法是
 * 淺端偏黃、深端偏紅（暖移），OKLCH 鎖色相、RGB 插值只在給定錨點間連線，
 * 都產不出這個特徵。混白／混黑則會等比稀釋飽和度，中間調永遠不夠飽和。
 *
 * 規律的三條曲線（皆相對 500 錨點）：
 *   H 色相 — locked 型鎖死；rotating 型隨明度暖移
 *   S 飽和 — 中段拱起，兩端收斂
 *   L 亮度 — 由錨點往兩端插值，接近線性
 *
 * 參數來自 design-spec.json 的實際標註值反解，還原度：
 *   locked（對 Color01）  平均 RGB 距離 1.11
 *   rotating（對 Color02）平均 RGB 距離 0.00（逐位元命中）
 *
 * 無外部依賴，pure JS，deterministic。
 */

/** 50 與 950 設計稿未定義，為 token 需求外推，不受設計稿約束 */
export const EXTRAPOLATED_STOPS = [50, 950];

export const RAMP_KINDS = {
  /** 主色型：色相鎖死。對應設計稿 Color01 的 100–700 段 */
  locked: {
    lightEndL: 93.5,
    darkEndL: 18.4,
    stops: {
      50: { dh: 0, sMul: 0.3, lw: 1.054 },
      100: { dh: 0, sMul: 0.39, lw: 1.0 },
      200: { dh: 0, sMul: 0.46, lw: 0.848 },
      300: { dh: 0, sMul: 0.63, lw: 0.395 },
      400: { dh: 0, sMul: 0.88, lw: 0.161 },
      500: { dh: 0, sMul: 1.0, lw: 0 },
      600: { dh: 0, sMul: 1.02, lw: 0.5 },
      700: { dh: 0, sMul: 1.0, lw: 1.0 },
    },
  },
  /** 暖色副色型：色相隨明度暖移。對應設計稿 Color02 全段 */
  rotating: {
    lightEndL: 91.8,
    darkEndL: 27.8,
    stops: {
      50: { dh: 10.5, sMul: 1.03, lw: 1.16 },
      100: { dh: 9.3, sMul: 1.036, lw: 1.0 },
      200: { dh: 7.5, sMul: 1.038, lw: 0.775 },
      300: { dh: 6.2, sMul: 1.031, lw: 0.499 },
      400: { dh: 2.4, sMul: 1.006, lw: 0.204 },
      500: { dh: 0, sMul: 1.0, lw: 0 },
      600: { dh: -4.0, sMul: 0.949, lw: 0.194 },
      700: { dh: -7.3, sMul: 0.934, lw: 0.502 },
      800: { dh: -9.7, sMul: 0.839, lw: 0.767 },
      900: { dh: -9.3, sMul: 0.79, lw: 1.0 },
      950: { dh: -9.0, sMul: 0.75, lw: 1.31 },
    },
  },
};

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/**
 * #rgb → #rrggbb by digit duplication, same approach as color-scale.js's
 * short-hex handling. Kept as a separate pre-step (not folded into
 * hexToHsl()'s own 6-digit regex) so hexToHsl() keeps rejecting 3-digit
 * input when called directly — pinned by its own unit test.
 * @param {string} hex
 * @returns {string}
 */
function expandShortHex(hex) {
  const m = /^(#?)([0-9A-Fa-f])([0-9A-Fa-f])([0-9A-Fa-f])$/.exec(hex);
  if (!m) return hex;
  return `${m[1]}${m[2]}${m[2]}${m[3]}${m[3]}${m[4]}${m[4]}`;
}

/**
 * HEX → HSL
 * @param {string} hex `#RRGGBB`（可省略 #）
 * @returns {{ h: number, s: number, l: number }} h 為 0–360，s/l 為 0–100
 */
export function hexToHsl(hex) {
  const clean = hex.replace(/^#/, "");
  if (!/^[0-9A-Fa-f]{6}$/.test(clean)) {
    throw new Error(`無效的 HEX 色碼：${hex}，請使用 #RRGGBB 格式`);
  }
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;

  if (max === min) return { h: 0, s: 0, l: l * 100 };

  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h;
  if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;

  return { h: (h / 6) * 360, s: s * 100, l: l * 100 };
}

/**
 * HSL → HEX
 * @param {number} h 色相（度，自動正規化到 0–360）
 * @param {number} s 飽和度 0–100（超出範圍會被夾住）
 * @param {number} l 亮度 0–100（超出範圍會被夾住）
 * @returns {string} 小寫 `#rrggbb`
 */
export function hslToHex(h, s, l) {
  const hn = (((h % 360) + 360) % 360) / 360;
  const sn = clamp(s, 0, 100) / 100;
  const ln = clamp(l, 0, 100) / 100;

  let r;
  let g;
  let b;
  if (sn === 0) {
    r = ln;
    g = ln;
    b = ln;
  } else {
    const q = ln < 0.5 ? ln * (1 + sn) : ln + sn - ln * sn;
    const p = 2 * ln - q;
    const hue2rgb = (t) => {
      let tt = t;
      if (tt < 0) tt += 1;
      if (tt > 1) tt -= 1;
      if (tt < 1 / 6) return p + (q - p) * 6 * tt;
      if (tt < 1 / 2) return q;
      if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
      return p;
    };
    r = hue2rgb(hn + 1 / 3);
    g = hue2rgb(hn);
    b = hue2rgb(hn - 1 / 3);
  }

  return `#${[r, g, b].map((v) => Math.round(v * 255).toString(16).padStart(2, "0")).join("")}`;
}

/**
 * 感知亮度（0–1）。色階遞減一律以此判定；HSL 的 L 在跨色相比較時會失準
 * （同 L 的綠看起來比藍亮）。
 */
export function perceivedLuminance(hex) {
  const c = hex.replace(/^#/, "");
  return (
    (0.299 * parseInt(c.slice(0, 2), 16) +
      0.587 * parseInt(c.slice(2, 4), 16) +
      0.114 * parseInt(c.slice(4, 6), 16)) /
    255
  );
}

/**
 * 依 HSL 規律，從單一錨點展開色階。
 *
 * @param {string} anchorHex 錨點色，對應 500 階
 * @param {'locked'|'rotating'} kind ramp 類型
 * @returns {Record<number, string>} 以階數為鍵的小寫 HEX map
 */
export function buildRamp(anchorHex, kind) {
  const cfg = RAMP_KINDS[kind];
  if (!cfg) throw new Error(`未知的 ramp 類型：${kind}，可用值為 locked / rotating`);

  // #rgb 短碼先展開為 6 碼，contract 承諾 #RRGGBB 或 #rgb 皆可
  const expandedAnchorHex = expandShortHex(anchorHex);
  const anchor = hexToHsl(expandedAnchorHex);

  // 端點必須自適應。lightEndL / darkEndL 是從設計稿錨點擬合出來的絕對亮度，
  // 錨點一旦比 darkEndL 更暗（如 #0E5040，L=18.4 < 27.8），往「深端」插值
  // 反而會變亮，色階整條倒轉。夾住後對設計稿的兩個錨點結果不變。
  const darkEnd = Math.min(cfg.darkEndL, anchor.l * 0.65);
  const lightEnd = Math.max(cfg.lightEndL, anchor.l + (100 - anchor.l) * 0.5);

  const ramp = {};
  for (const [key, { dh, sMul, lw }] of Object.entries(cfg.stops)) {
    const stop = Number(key);
    if (stop === 500) {
      // 500 直接沿用錨點（展開後的 6 碼），避免 HSL 來回轉換產生 ±1 誤差
      ramp[stop] = expandedAnchorHex.toLowerCase();
      continue;
    }
    const endL = stop < 500 ? lightEnd : darkEnd;
    ramp[stop] = hslToHex(anchor.h + dh, anchor.s * sMul, anchor.l + (endL - anchor.l) * lw);
  }

  return ramp;
}

/**
 * 產生與另外兩支 script 同構的輸出。缺值填 `null`，由呼叫方檢查。
 *
 * @param {string} hex 錨點色
 * @param {'locked'|'rotating'} kind ramp 類型
 */
export function generateScale(hex, kind = "locked") {
  const ramp = buildRamp(hex, kind);
  const colorScale = {};
  for (const [stop, value] of Object.entries(ramp)) {
    const { h, s, l } = hexToHsl(value);
    colorScale[stop] = {
      hex: value,
      hsl: `hsl(${h.toFixed(1)} ${s.toFixed(1)}% ${l.toFixed(1)}%)`,
      oklch: null,
      rgb: null,
    };
  }
  return {
    anchors: [hex.toLowerCase().startsWith("#") ? hex.toLowerCase() : `#${hex.toLowerCase()}`],
    kind,
    detectedLevel: null,
    colorScale,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// CLI 入口
// ─────────────────────────────────────────────────────────────────────────────

const isMain =
  typeof process !== "undefined" &&
  process.argv[1] &&
  process.argv[1].endsWith("color-scale-hsl.js");

if (isMain) {
  const args = process.argv.slice(2);
  const hex = args.find((a) => !a.startsWith("--"));
  const kindIdx = args.indexOf("--kind");
  const kind = kindIdx >= 0 ? args[kindIdx + 1] : "locked";

  if (!hex) {
    console.error('用法：node color-scale-hsl.js "#HEX" [--kind locked|rotating]');
    process.exit(1);
  }
  if (!RAMP_KINDS[kind]) {
    process.stderr.write(`Error: 未知的 ramp 類型「${kind}」，可用值為 locked / rotating。\n`);
    process.exit(1);
  }

  try {
    console.log(JSON.stringify(generateScale(hex, kind), null, 2));
  } catch (err) {
    process.stderr.write(`Error: ${err.message}\n`);
    process.exit(1);
  }
}
