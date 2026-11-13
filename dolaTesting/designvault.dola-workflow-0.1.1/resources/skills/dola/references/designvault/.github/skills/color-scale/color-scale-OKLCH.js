/**
 * color-scale.js
 * 輸入 HEX 色碼（視為 500 錨點），在 OKLCH 色彩空間計算感知均勻的 100–900 系列色。
 *
 * 使用方式：
 *   node color-scale.js "#3366FF"
 *
 * 或在 Node.js 環境 import：
 *   import { generateScale } from './color-scale.js';
 *
 * 無外部依賴，pure JS，deterministic。
 */

// ─────────────────────────────────────────────────────────────────────────────
// 常數表
// ─────────────────────────────────────────────────────────────────────────────

/** 每個步階的 OKLCH L 目標值（500 為錨點，不使用此表中的 500 項）*/
const L_TARGETS = {
    100: 0.944,
    200: 0.898,
    300: 0.824,
    400: 0.704,
    500: null, // 錨點，由輸入色決定
    600: 0.488,
    700: 0.421,
    800: 0.352,
    900: 0.279,
};

/** 每個步階的 C 縮放因子（500 = 1.0 基準）*/
const C_FACTORS = {
    100: 0.25,
    200: 0.45,
    300: 0.7,
    400: 0.9,
    500: 1.0,
    600: 0.95,
    700: 0.85,
    800: 0.7,
    900: 0.55,
};

/** L 目標值到步階的對照（用於 detectLevel）*/
const LEVEL_L_MAP = [
    { level: 100, L: 0.944 },
    { level: 200, L: 0.898 },
    { level: 300, L: 0.824 },
    { level: 400, L: 0.704 },
    { level: 500, L: 0.554 }, // 中間參考值
    { level: 600, L: 0.488 },
    { level: 700, L: 0.421 },
    { level: 800, L: 0.352 },
    { level: 900, L: 0.279 },
];

// ─────────────────────────────────────────────────────────────────────────────
// Task 2.1 — HEX → linear sRGB
// ─────────────────────────────────────────────────────────────────────────────

/**
 * #rgb → #rrggbb by digit duplication, same approach as color-scale.js's
 * short-hex handling. Kept as a separate pre-step (not folded into
 * hexToLinearSRGB()'s own 6-digit regex) so hexToLinearSRGB() keeps
 * rejecting 3-digit input when called directly — pinned by its own unit test.
 * @param {string} hex
 * @returns {string}
 */
function expandShortHex(hex) {
    const m = /^(#?)([0-9A-Fa-f])([0-9A-Fa-f])([0-9A-Fa-f])$/.exec(hex);
    if (!m) return hex;
    return `${m[1]}${m[2]}${m[2]}${m[3]}${m[3]}${m[4]}${m[4]}`;
}

/**
 * 解碼 HEX 字串為 0–1 範圍的 linear sRGB 三元組。
 * @param {string} hex — 如 "#3366FF" 或 "3366FF"
 * @returns {{ r: number, g: number, b: number }} linear sRGB（gamma 已解碼）
 */
function hexToLinearSRGB(hex) {
    const clean = hex.replace(/^#/, "");
    if (!/^[0-9A-Fa-f]{6}$/.test(clean)) {
        throw new Error(`無效的 HEX 色碼：${hex}，請使用 #RRGGBB 格式`);
    }
    const r8 = parseInt(clean.slice(0, 2), 16) / 255;
    const g8 = parseInt(clean.slice(2, 4), 16) / 255;
    const b8 = parseInt(clean.slice(4, 6), 16) / 255;

    return {
        r: gammaToLinear(r8),
        g: gammaToLinear(g8),
        b: gammaToLinear(b8),
    };
}

/** sRGB gamma 解碼（IEC 61966-2-1） */
function gammaToLinear(c) {
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

/** linear sRGB → sRGB gamma 編碼 */
function linearToGamma(c) {
    const clamped = Math.max(0, Math.min(1, c));
    return clamped <= 0.0031308 ? clamped * 12.92 : 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055;
}

// ─────────────────────────────────────────────────────────────────────────────
// Task 2.2 — linear sRGB → XYZ D65
// ─────────────────────────────────────────────────────────────────────────────

/**
 * linear sRGB → XYZ D65（IEC 61966-2-1 矩陣）
 * @param {number} r — linear sRGB R (0–1)
 * @param {number} g — linear sRGB G (0–1)
 * @param {number} b — linear sRGB B (0–1)
 * @returns {{ x: number, y: number, z: number }}
 */
function linearSRGBToXYZ(r, g, b) {
    return {
        x: 0.4123907992659595 * r + 0.357584339383878 * g + 0.1804807884018343 * b,
        y: 0.21263900587151027 * r + 0.715168678767756 * g + 0.07219231536073371 * b,
        z: 0.01933081871559182 * r + 0.11919477979462598 * g + 0.9505321522496607 * b,
    };
}

/**
 * XYZ D65 → linear sRGB（逆矩陣）
 */
function xyzToLinearSRGB(x, y, z) {
    return {
        r: 3.2409699419045226 * x - 1.5373831775700939 * y - 0.4986107602930034 * z,
        g: -0.9692436362808796 * x + 1.8759675015077202 * y + 0.0415550574071756 * z,
        b: 0.0556300796969936 * x - 0.2039769588889765 * y + 1.0569715142428786 * z,
    };
}

// ─────────────────────────────────────────────────────────────────────────────
// Task 2.3 — XYZ → OKLab
// ─────────────────────────────────────────────────────────────────────────────

/**
 * XYZ D65 → OKLab（Björn Ottosson 2020）
 * @returns {{ L: number, a: number, b: number }}
 */
function xyzToOKLab(x, y, z) {
    // M1: XYZ → LMS（近似值）
    const l = 0.8189330101 * x + 0.3618667424 * y - 0.1288597137 * z;
    const m = 0.0329845436 * x + 0.9293118715 * y + 0.0361456387 * z;
    const s = 0.0482003018 * x + 0.2643662691 * y + 0.633851707 * z;

    // 立方根
    const l_ = Math.cbrt(l);
    const m_ = Math.cbrt(m);
    const s_ = Math.cbrt(s);

    // M2: LMS' → OKLab
    return {
        L: 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_,
        a: 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_,
        b: 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_,
    };
}

/**
 * OKLab → XYZ D65（逆轉換）
 */
function oklabToXYZ(L, a, b) {
    const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
    const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
    const s_ = L - 0.0894841775 * a - 1.291485548 * b;

    const l = l_ * l_ * l_;
    const m = m_ * m_ * m_;
    const s = s_ * s_ * s_;

    return {
        x: 1.2270138511035211 * l - 0.5577999806518222 * m + 0.2812561489664678 * s,
        y: -0.0405801784232806 * l + 1.1122568696168302 * m - 0.0716766786656012 * s,
        z: -0.0763812845057069 * l - 0.4214819784180127 * m + 1.5861632204407947 * s,
    };
}

// ─────────────────────────────────────────────────────────────────────────────
// Task 2.4 — OKLab ↔ OKLCH
// ─────────────────────────────────────────────────────────────────────────────

/**
 * OKLab → OKLCH（極座標轉換）
 * @returns {{ L: number, C: number, H: number }} H 為角度（deg）
 */
function oklabToOKLCH(L, a, b) {
    const C = Math.sqrt(a * a + b * b);
    let H = Math.atan2(b, a) * (180 / Math.PI);
    if (H < 0) H += 360;
    return { L, C, H };
}

/**
 * OKLCH → OKLab
 */
function oklchToOKLab(L, C, H) {
    const hRad = H * (Math.PI / 180);
    return {
        L,
        a: C * Math.cos(hRad),
        b: C * Math.sin(hRad),
    };
}

// ─────────────────────────────────────────────────────────────────────────────
// Task 2.5 — 完整反向鏈：OKLCH → HEX
// ─────────────────────────────────────────────────────────────────────────────

/**
 * OKLCH → HEX（含 sRGB clamp）
 * @param {number} L
 * @param {number} C
 * @param {number} H
 * @returns {string} — 如 "#3366FF"
 */
function oklchToHex(L, C, H) {
    const lab = oklchToOKLab(L, C, H);
    const xyz = oklabToXYZ(lab.L, lab.a, lab.b);
    const lin = xyzToLinearSRGB(xyz.x, xyz.y, xyz.z);

    // Task 2.6 — sRGB clamp
    const r = Math.round(linearToGamma(lin.r) * 255);
    const g = Math.round(linearToGamma(lin.g) * 255);
    const b = Math.round(linearToGamma(lin.b) * 255);

    const toHex2 = (n) => Math.max(0, Math.min(255, n)).toString(16).padStart(2, "0");
    return `#${toHex2(r)}${toHex2(g)}${toHex2(b)}`.toUpperCase();
}

// ─────────────────────────────────────────────────────────────────────────────
// Task 3.4 — detectLevel
// ─────────────────────────────────────────────────────────────────────────────

/**
 * 將輸入色的 OKLCH L 值對應到最近的步階（100–900）。
 * @param {number} L — OKLCH L 值（0–1）
 * @returns {number} — 100 / 200 / ... / 900
 */
function detectLevel(L) {
    let closest = LEVEL_L_MAP[0];
    let minDiff = Math.abs(L - closest.L);
    for (const entry of LEVEL_L_MAP) {
        const diff = Math.abs(L - entry.L);
        if (diff < minDiff) {
            minDiff = diff;
            closest = entry;
        }
    }
    return closest.level;
}

// ─────────────────────────────────────────────────────────────────────────────
// Task 3.3 / 3.5 — generateScale（主函式）
// ─────────────────────────────────────────────────────────────────────────────

/**
 * 輸入 HEX（視為 500 錨點），輸出 100–900 系列色 JSON。
 *
 * @param {string} hex — 如 "#167E66"
 * @returns {{
 *   input: string,
 *   detectedLevel: number,
 *   scale: Record<string, { hex: string, oklch: string }>
 * }}
 */
function generateScale(hex) {
    // 輸入色 → OKLCH（#rgb 短碼先展開為 6 碼，contract 承諾 #RRGGBB 或 #rgb 皆可）
    const linRGB = hexToLinearSRGB(expandShortHex(hex));
    const xyz = linearSRGBToXYZ(linRGB.r, linRGB.g, linRGB.b);
    const lab = xyzToOKLab(xyz.x, xyz.y, xyz.z);
    const { L: anchorL, C: anchorC, H: anchorH } = oklabToOKLCH(lab.L, lab.a, lab.b);

    const detectedLevel = detectLevel(anchorL);

    const colorScale = {};

    for (const step of [100, 200, 300, 400, 500, 600, 700, 800, 900]) {
        let targetL, targetC;

        if (step === 500) {
            // 500 = 錨點，直接使用輸入色
            targetL = anchorL;
            targetC = anchorC;
        } else {
            targetL = L_TARGETS[step];
            targetC = anchorC * C_FACTORS[step];
        }

        const resultHex = oklchToHex(targetL, targetC, anchorH);

        // oklch 字串，數值四捨五入到小數點後 3 位
        const oklchStr = `oklch(${targetL.toFixed(3)} ${targetC.toFixed(3)} ${anchorH.toFixed(1)})`;

        colorScale[String(step)] = { hex: resultHex, oklch: oklchStr, rgb: null, hsl: null };
    }

    const normalized = hex.toUpperCase().startsWith("#") ? hex.toUpperCase() : `#${hex.toUpperCase()}`;
    return {
        anchors: [normalized],
        detectedLevel,
        colorScale,
    };
}

// ─────────────────────────────────────────────────────────────────────────────
// CLI 入口
// ─────────────────────────────────────────────────────────────────────────────

/** 只接受亮度落在 400–600 的顏色作為基準色 */
const VALID_LEVELS = new Set([400, 500, 600]);

const isMain = typeof process !== "undefined" && process.argv[1] && process.argv[1].endsWith("color-scale-OKLCH.js");

if (isMain) {
    const input = process.argv[2];
    if (!input) {
        console.error('用法：node color-scale-OKLCH.js "#HEX"');
        process.exit(1);
    }

    let linRGBCheck;
    try {
        linRGBCheck = hexToLinearSRGB(expandShortHex(input));
    } catch (err) {
        process.stderr.write(`Error: ${err.message}\n`);
        process.exit(1);
    }
    const xyzCheck = linearSRGBToXYZ(linRGBCheck.r, linRGBCheck.g, linRGBCheck.b);
    const labCheck = xyzToOKLab(xyzCheck.x, xyzCheck.y, xyzCheck.z);
    const level = detectLevel(labCheck.L);

    if (!VALID_LEVELS.has(level)) {
        process.stderr.write(`Error: 輸入色亮度落在第 ${level} 階，超出可接受範圍（400–600）。\n` + `請改用中性亮度的顏色作為基準色。\n`);
        process.exit(1);
    }

    const result = generateScale(input);
    console.log(JSON.stringify(result, null, 2));
}

export { generateScale, detectLevel, hexToLinearSRGB, oklchToHex };
