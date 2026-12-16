/* 115.05 軟體檢測碼中 axe-core 未涵蓋者的自建檢查 */

import {
  loadTwSpec,
  loadCheckCodeMap,
  getCheckCode,
  levelIncludes,
} from "./tw-spec.js";

/* 第三方樣式表判定：路徑含下列片段，或與頁面不同網域（可在此集中調整） */
export const THIRD_PARTY_PATH_SEGMENTS = ["/lib/", "/vendor/", "/node_modules/", "/third-party/"];

const CHECK_META = {
  HM1110106C: {
    title: "空替代文字的圖片不得有 title 屬性",
    severity: "Medium",
    fix: "裝飾圖維持 alt=\"\" 並移除 title；若圖片有意義，改寫 alt 而非 title。",
  },
  HM1130103C: {
    title: "選項分群 <optgroup> 缺少 label",
    severity: "Medium",
    fix: "為每個 <optgroup> 提供非空白的 label 屬性。",
  },
  HM1130104C: {
    title: "表單欄位僅以 placeholder 作為標籤",
    severity: "Medium",
    fix: "placeholder 輸入後即消失，不能取代標籤；請加上 <label for> 或 title。",
  },
  HM1130105C: {
    title: "欄位組 <fieldset> 缺少 <legend> 標題",
    severity: "Medium",
    fix: "在 <fieldset> 第一個子元素放入有文字的 <legend>。",
  },
  HM1240400C: {
    title: "毗鄰圖片與文字連結重複",
    severity: "Low",
    fix: "把連往相同資源的圖片與文字合併成同一個 <a>，圖片改用 alt=\"\"，避免連結文字重複朗讀。",
  },
  ME1320200C: {
    title: "下載檔案未提供開放格式",
    severity: "Low",
    fix: "Office 檔案（doc/xls/ppt）旁另提供 ODF 或 PDF 版本。",
  },
  CS2140401C: {
    title: "字型尺寸使用絕對單位",
    unit: "rules",
    severity: "Medium",
    fix: "font-size 改用 rem、em、% 或具名尺寸（如 small、large）。",
  },
  CS3140802C: {
    title: "樣式表未指定行距",
    severity: "Low",
    fix: "在主要內容的 CSS 規則中設定 line-height。",
  },
  HM3240900C: {
    title: "連結缺少 title 屬性（AAA）",
    severity: "Low",
    fix: "AAA 等級要求每個連結同時有連結文字與非空白的 title。",
  },
  HM3241000C: {
    title: "網頁沒有任何標題元素",
    severity: "Medium",
    fix: "以 <h1>～<h6> 標示頁面結構。",
  },
};

/* 頁面內執行的自建檢查 */
function runChecksInPage({ codes, thirdPartyPaths }) {
  const textOf = (el) => (el.textContent || "").replace(/\s+/g, " ").trim();
  const targetOf = (el) => {
    const parts = [];
    let node = el;
    while (node && node.nodeType === 1 && parts.length < 5) {
      if (node.id) {
        parts.unshift(`#${node.id}`);
        break;
      }
      const parent = node.parentElement;
      const tag = node.tagName.toLowerCase();
      if (!parent) {
        parts.unshift(tag);
        break;
      }
      const same = [...parent.children].filter((c) => c.tagName === node.tagName);
      parts.unshift(same.length > 1 ? `${tag}:nth-of-type(${same.indexOf(node) + 1})` : tag);
      node = parent;
    }
    return parts.join(" > ");
  };
  const item = (el, note) => ({
    element: el.outerHTML.slice(0, 160),
    target: targetOf(el),
    ...(note ? { note } : {}),
  });
  const cssRules = () => {
    const rules = [];
    let skipped = 0;
    const walk = (list) => {
      for (const r of list) {
        if (r.style) rules.push(r);
        if (r.cssRules) walk(r.cssRules);
      }
    };
    for (const sheet of document.styleSheets) {
      try {
        walk(sheet.cssRules);
      } catch {
        skipped++;
      }
    }
    return { rules, skipped };
  };
  const skippedNote = (n) => (n > 0 ? `略過 ${n} 個無法讀取的跨網域樣式表` : undefined);
  const hasAltImage = (a) =>
    [...a.querySelectorAll("img")].some((i) => (i.getAttribute("alt") || "").trim());

  const CHECKS = {
    HM1110106C: () =>
      [...document.querySelectorAll('img[alt=""][title]')].map((el) => item(el)),
    HM1130103C: () =>
      [...document.querySelectorAll("optgroup")]
        .filter((g) => !(g.getAttribute("label") || "").trim())
        .map((el) => item(el)),
    HM1130104C: () => {
      const SKIP = ["hidden", "submit", "button", "reset", "image"];
      return [...document.querySelectorAll("input[placeholder], textarea[placeholder]")]
        .filter((el) => !SKIP.includes((el.getAttribute("type") || "").toLowerCase()))
        .filter(
          (el) =>
            ![...(el.labels || [])].some((l) => textOf(l)) &&
            !(el.getAttribute("title") || "").trim() &&
            !(el.getAttribute("aria-label") || "").trim() &&
            !el.getAttribute("aria-labelledby"),
        )
        .map((el) => item(el, "axe 視 placeholder 為名稱，但 115.05 要求 <label> 或 title"));
    },
    HM1130105C: () =>
      [...document.querySelectorAll("fieldset")]
        .filter((f) => {
          const legend = f.querySelector(":scope > legend");
          return !legend || !textOf(legend);
        })
        .map((el) => item(el)),
    HM1240400C: () => {
      const issues = [];
      for (const a of document.querySelectorAll("a[href]")) {
        const img = a.querySelector("img[alt]");
        const alt = img ? img.getAttribute("alt").trim() : "";
        if (alt && textOf(a) === alt) {
          issues.push(item(a, "連結內圖片替代文字與連結文字重複"));
          continue;
        }
        let next = a.nextSibling;
        while (next && next.nodeType === 3 && !next.textContent.trim()) next = next.nextSibling;
        if (!next || next.nodeType !== 1 || next.tagName !== "A" || next.href !== a.href) continue;
        const aImg = !textOf(a) && hasAltImage(a);
        const nImg = !textOf(next) && hasAltImage(next);
        if ((aImg && textOf(next)) || (nImg && textOf(a))) {
          issues.push(item(a, "毗鄰的圖片連結與文字連結連往相同資源"));
        }
      }
      return issues;
    },
    ME1320200C: () => {
      const PROPRIETARY = /\.(docx?|xlsx?|pptx?)$/i;
      const OPEN = /\.(od[tsp]|pdf|html?)$/i;
      const links = [...document.querySelectorAll("a[href]")].map((a) => {
        const raw = a.getAttribute("href") || "";
        let path;
        try {
          path = new URL(raw, document.baseURI).pathname;
        } catch {
          path = raw.split(/[?#]/)[0];
        }
        return { a, path };
      });
      const base = (p) => p.replace(/\.[^./]+$/, "");
      const open = new Set(links.filter((l) => OPEN.test(l.path)).map((l) => base(l.path)));
      return links
        .filter((l) => PROPRIETARY.test(l.path) && !open.has(base(l.path)))
        .map((l) => item(l.a, "僅提供非開放格式下載"));
    },
    CS2140401C: () => {
      const ABS = /(^|[\s(,])-?\d*\.?\d+(px|pt|pc|cm|mm|in|q)\b/i;
      const { rules, skipped } = cssRules();
      const pageHost = location.hostname;
      const sheetInfo = (sheet) => {
        if (!sheet || !sheet.href) return { sheet: "<style>", origin: "own" };
        try {
          const url = new URL(sheet.href, document.baseURI);
          const path = url.pathname.toLowerCase();
          const third = url.hostname !== pageHost || thirdPartyPaths.some((p) => path.includes(p));
          return { sheet: url.origin + url.pathname, origin: third ? "thirdParty" : "own" };
        } catch {
          return { sheet: sheet.href, origin: "own" };
        }
      };
      const STRIP = /::?(before|after|first-line|first-letter)\b|::[\w-]+(\([^)]*\))?|:(hover|focus|focus-within|focus-visible|active|visited|link|any-link|target|checked|indeterminate|disabled|enabled|placeholder-shown|-webkit-[\w-]+|-moz-[\w-]+)(\([^)]*\))?/gi;
      const tryQuery = (sel) => {
        try {
          return document.querySelector(sel) ? true : false;
        } catch {
          return null;
        }
      };
      const unusedOf = (selector) => {
        if (!selector) return null;
        if (tryQuery(selector) === true) return false;
        const cleaned = selector.replace(STRIP, "").trim();
        if (cleaned === selector.trim()) return tryQuery(selector) === null ? null : true;
        const found = tryQuery(cleaned);
        return found === null ? null : !found;
      };
      const issues = [];
      for (const r of rules) {
        const v = r.style.fontSize || "";
        if (!ABS.test(v)) continue;
        const info = sheetInfo(r.parentStyleSheet);
        const selector = r.selectorText || "";
        const zero = parseFloat(v.replace(/^[^\d.-]*/, "")) === 0;
        issues.push({
          element: `${selector || "@rule"} { font-size: ${v} }`,
          target: info.sheet,
          sheet: info.sheet,
          origin: info.origin,
          selector,
          value: v,
          unused: unusedOf(selector),
          ...(zero ? { zero: true } : {}),
        });
      }
      for (const el of document.querySelectorAll("[style]")) {
        const v = el.style.fontSize || "";
        if (!ABS.test(v)) continue;
        issues.push({
          ...item(el, "行內樣式"),
          sheet: "<inline style>",
          origin: "own",
          selector: targetOf(el),
          value: v,
          unused: false,
          ...(parseFloat(v) === 0 ? { zero: true } : {}),
        });
      }
      issues.sort((a, b) => (a.origin === b.origin ? 0 : a.origin === "own" ? -1 : 1));
      return { issues, note: skippedNote(skipped) };
    },
    CS3140802C: () => {
      const { rules, skipped } = cssRules();
      const found =
        rules.some((r) => r.style.lineHeight) ||
        [...document.querySelectorAll("[style]")].some((el) => el.style.lineHeight);
      if (found || skipped > 0) return { issues: [], note: skippedNote(skipped) };
      return [item(document.documentElement, "樣式表中沒有任何 line-height 規則")];
    },
    HM3240900C: () =>
      [...document.querySelectorAll("a[href]")]
        .filter((a) => !(a.getAttribute("title") || "").trim())
        .map((el) => item(el)),
    HM3241000C: () =>
      document.querySelector('h1, h2, h3, h4, h5, h6, [role="heading"]')
        ? []
        : [item(document.body, "頁面沒有任何 <h1>～<h6> 或 role=heading")],
  };

  const out = {};
  for (const code of codes) {
    try {
      const r = CHECKS[code]();
      out[code] = Array.isArray(r) ? { issues: r } : r;
    } catch (e) {
      out[code] = { error: String((e && e.message) || e) };
    }
  }

  out.__components = {
    nonText: !!document.querySelector(
      'img, svg, canvas, object, embed, area, input[type="image"], [role="img"]',
    ),
    media: !!document.querySelector(
      'video, audio, object, embed, iframe[src*="youtube"], iframe[src*="vimeo"]',
    ),
    form: !!document.querySelector('input:not([type="hidden"]), select, textarea'),
  };
  return out;
}

/* 字級規則依樣式表與來源彙整（供報告摘要） */
export function summarizeCssRules(issues) {
  const example = (i) => ({
    selector: i.selector,
    value: i.value,
    unused: i.unused ?? null,
    ...(i.zero ? { zero: true } : {}),
  });
  const sheets = new Map();
  const summary = { unit: "rules", total: issues.length, own: 0, thirdParty: 0, unused: 0, unusedUnknown: 0, zero: 0 };
  for (const i of issues) {
    summary[i.origin === "thirdParty" ? "thirdParty" : "own"]++;
    if (i.unused === true) summary.unused++;
    else if (i.unused === null || i.unused === undefined) summary.unusedUnknown++;
    if (i.zero) summary.zero++;
    if (!sheets.has(i.sheet)) sheets.set(i.sheet, { sheet: i.sheet, origin: i.origin, count: 0, unused: 0, examples: [] });
    const s = sheets.get(i.sheet);
    s.count++;
    if (i.unused === true) s.unused++;
    if (s.examples.length < (i.origin === "own" ? 5 : 2)) s.examples.push(example(i));
  }
  summary.bySheet = [...sheets.values()].sort(
    (a, b) => (a.origin === b.origin ? b.count - a.count : a.origin === "own" ? -1 : 1),
  );
  summary.ownExamples = issues.filter((i) => i.origin === "own").slice(0, 5).map(example);
  return summary;
}

export class OfficialAccessibilityEvaluator {
  constructor() {
    this.spec = loadTwSpec();
    this.map = loadCheckCodeMap();
  }

  customCodesForLevel(level = "AA") {
    return this.map.custom.filter((code) => {
      const c = getCheckCode(code);
      return c && levelIncludes(level, c.level);
    });
  }

  async evaluate(page, level = "AA") {
    const codes = this.customCodesForLevel(level);
    const raw = await page.evaluate(runChecksInPage, {
      codes,
      thirdPartyPaths: THIRD_PARTY_PATH_SEGMENTS,
    });
    const violations = [];
    const passes = [];
    const errors = [];

    for (const code of codes) {
      const r = raw[code] || { error: "檢查未回傳結果" };
      const c = getCheckCode(code);
      const meta = CHECK_META[code];
      if (r.error) {
        errors.push({ code, error: r.error });
      } else if (r.issues.length > 0) {
        violations.push({
          code,
          sc: c.sc,
          level: c.level,
          title: meta.title,
          message: c.message,
          severity: meta.severity,
          fixSuggestion: meta.fix,
          issues: r.issues,
          note: r.note,
          ...(meta.unit ? { unit: meta.unit } : {}),
          ...(code === "CS2140401C" ? { summary: summarizeCssRules(r.issues) } : {}),
        });
      } else {
        passes.push({ code, sc: c.sc, level: c.level, note: r.note });
      }
    }

    return {
      violations,
      passes,
      errors,
      components: raw.__components || null,
      checksRun: codes.length,
    };
  }
}

export { CHECK_META };
export default OfficialAccessibilityEvaluator;
