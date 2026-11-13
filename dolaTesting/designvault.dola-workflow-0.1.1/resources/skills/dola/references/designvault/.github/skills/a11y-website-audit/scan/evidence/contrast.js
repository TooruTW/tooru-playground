/* 色彩對比計算與色彩表合併 */

const HEX_RE = /^#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;

export function parseColor(input) {
  if (input && typeof input === "object" && "r" in input) {
    return { r: input.r, g: input.g, b: input.b, a: input.a ?? 1 };
  }
  if (typeof input !== "string") return null;
  const s = input.trim().toLowerCase();
  if (s === "transparent") return { r: 0, g: 0, b: 0, a: 0 };
  if (HEX_RE.test(s)) {
    let h = s.slice(1);
    if (h.length <= 4) h = [...h].map((c) => c + c).join("");
    const n = (i) => parseInt(h.slice(i, i + 2), 16);
    return { r: n(0), g: n(2), b: n(4), a: h.length === 8 ? n(6) / 255 : 1 };
  }
  const m = s.match(/^rgba?\(([^)]+)\)$/);
  if (!m) return null;
  const parts = m[1].split(/[\s,/]+/).filter(Boolean);
  if (parts.length < 3) return null;
  const ch = (v) => (v.endsWith("%") ? (parseFloat(v) * 255) / 100 : parseFloat(v));
  const a = parts[3] === undefined ? 1 : parts[3].endsWith("%") ? parseFloat(parts[3]) / 100 : parseFloat(parts[3]);
  const c = { r: ch(parts[0]), g: ch(parts[1]), b: ch(parts[2]), a };
  return Object.values(c).some(Number.isNaN) ? null : c;
}

export function toHex(color) {
  const c = parseColor(color);
  if (!c) return null;
  const h = (v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, "0");
  return `#${h(c.r)}${h(c.g)}${h(c.b)}`.toUpperCase();
}

/* 只接受 #RGB／#RRGGBB，供寫入 style 屬性前驗證 */
export function safeHex(value) {
  if (typeof value !== "string" || !/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(value.trim())) return null;
  return toHex(value.trim());
}

/* 前景疊在背景上（alpha 合成） */
export function blend(top, bottom) {
  const t = parseColor(top);
  const b = parseColor(bottom);
  const a = t.a + b.a * (1 - t.a);
  if (a === 0) return { r: 0, g: 0, b: 0, a: 0 };
  const mix = (x, y) => (x * t.a + y * b.a * (1 - t.a)) / a;
  return { r: mix(t.r, b.r), g: mix(t.g, b.g), b: mix(t.b, b.b), a };
}

/* 由元素往上的背景層合成實際背景色，最底層預設白色 */
export function compositeLayers(layers, base = "#FFFFFF") {
  let color = parseColor(base);
  for (const layer of [...layers].reverse()) {
    const c = parseColor(layer);
    if (c && c.a > 0) color = blend(c, color);
  }
  return { ...color, a: 1 };
}

export function relativeLuminance(color) {
  const c = parseColor(color);
  const lin = (v) => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b);
}

export function contrastRatioExact(fg, bg) {
  const bgc = compositeLayers([bg]);
  const fgc = blend(parseColor(fg), bgc);
  const l1 = relativeLuminance(fgc);
  const l2 = relativeLuminance(bgc);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

export function contrastRatio(fg, bg) {
  return Math.round(contrastRatioExact(fg, bg) * 100) / 100;
}

export function isLargeText(fontSizePx, fontWeight) {
  const size = Number(fontSizePx);
  const weight = Number(fontWeight) || (String(fontWeight) === "bold" ? 700 : 400);
  return size >= 24 || (size >= 18.66 && weight >= 700);
}

export function requiredRatio(entry = {}) {
  return entry.large || entry.nonText ? 3 : 4.5;
}

/* 判定是否達標：有色碼時以未四捨五入的值判定，避免 4.495 被進位成 4.5 */
export function meetsContrast(side, entry = {}) {
  if (!side) return null;
  const need = requiredRatio(entry);
  if (parseColor(side.fg) && parseColor(side.bg)) return contrastRatioExact(side.fg, side.bg) >= need;
  if (typeof side.ratio === "number") return side.ratio >= need;
  return null;
}

/* 色彩表合併：同一組前後色碼只列一列，name 取第一筆 */
export function mergeColorRows(items) {
  const rows = new Map();
  for (const item of items || []) {
    for (const c of item.colors || []) {
      if (!c.before && !c.after) continue;
      const key = [c.before?.fg, c.before?.bg, c.after?.fg, c.after?.bg]
        .map((v) => toHex(v) || String(v ?? ""))
        .join("|");
      const existing = rows.get(key);
      if (existing) {
        existing.itemIds.push(item.id);
        existing.large = existing.large && !!c.large;
        existing.bgUncertain = existing.bgUncertain || !!c.bgUncertain;
        if (item.result === "unknown") existing.unknown = true;
        continue;
      }
      rows.set(key, {
        name: c.name || item.title,
        sample: c.sample || "Aa 範例文字",
        before: c.before || null,
        after: c.after || null,
        large: !!c.large,
        nonText: !!c.nonText,
        bgUncertain: !!c.bgUncertain,
        unknown: item.result === "unknown",
        itemIds: [item.id],
      });
    }
  }
  return [...rows.values()];
}
