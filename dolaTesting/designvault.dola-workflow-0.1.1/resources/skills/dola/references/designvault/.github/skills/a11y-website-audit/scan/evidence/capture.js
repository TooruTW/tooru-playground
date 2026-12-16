/* Playwright 截圖、色彩量測與無障礙樹快照 */

import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";
import { compositeLayers, blend, contrastRatio, isLargeText, toHex } from "./contrast.js";
import {
  assertValid,
  currentShotName,
  inferState,
  isVisual,
  kindsOf,
  loadManifest,
  saveManifest,
  screenshotNames,
} from "./manifest.js";

export const PHASES = ["before", "after"];

const NETWORK_IDLE_MS = 8000;
const DEFAULT_SETTLE_MS = 300;
const FREEZE_CSS =`*,*::before,*::after{animation:none!important;transition:none!important;scroll-behavior:auto!important;caret-color:transparent!important}`;
const TEXT_SPACING_CSS = `*{line-height:1.5!important;letter-spacing:.12em!important;word-spacing:.16em!important}p{margin-bottom:2em!important}`;

export function resolveUrl(baseUrl, url = "/") {
  if (/^(https?|file):/i.test(url)) return url;
  const base = baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`;
  return new URL(String(url).replace(/^\//, ""), base).href;
}

export function validateBaseUrl(baseUrl) {
  let u;
  try {
    u = new URL(baseUrl);
  } catch (e) {
    throw new Error(`無效的 --base-url：${baseUrl}`, { cause: e });
  }
  if (!["http:", "https:", "file:"].includes(u.protocol)) throw new Error(`無效的 --base-url：${baseUrl}`);
  return true;
}

/* 開頁並固定截圖條件：等網路閒置與 wait 條件、關動畫、等字型、文字間距 */
async function openPage(context, { url, viewport, state, timeout, wait = {} }) {
  const page = await context.newPage();
  page.setDefaultTimeout(timeout);
  const vp = state === "reflow-320" ? { width: 320, height: viewport.height } : viewport;
  await page.setViewportSize(vp);
  await page.goto(url, { waitUntil: "load", timeout });
  await page.waitForLoadState("networkidle", { timeout: Math.min(timeout, NETWORK_IDLE_MS) }).catch(() => {});
  if (wait.selector) await page.waitForSelector(wait.selector, { state: "visible", timeout });
  if (wait.hidden) await page.waitForSelector(wait.hidden, { state: "hidden", timeout });
  await page.addStyleTag({ content: FREEZE_CSS });
  if (state === "text-spacing") await page.addStyleTag({ content: TEXT_SPACING_CSS });
  await page.evaluate(() => document.fonts.ready.then(() => true));
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  await page.waitForTimeout(wait.ms ?? DEFAULT_SETTLE_MS);
  return { page, viewport: vp };
}

/* 讀前景色與往上各層背景（以 canvas 正規化成 sRGB） */
async function readColor(page, selector, property = "color") {
  const raw = await page.evaluate(
    ({ selector, property }) => {
      const el = document.querySelector(selector);
      if (!el) return null;
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 1;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      const rgba = (value) => {
        ctx.clearRect(0, 0, 1, 1);
        ctx.fillStyle = "rgba(0,0,0,0)";
        ctx.fillStyle = value;
        ctx.fillRect(0, 0, 1, 1);
        const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
        return { r, g, b, a: a / 255 };
      };
      const cs = getComputedStyle(el);
      const fg = rgba(cs.getPropertyValue(property) || cs.color);
      const layers = [];
      let uncertain = false;
      let node = property === "color" ? el : el.parentElement;
      while (node && node.nodeType === 1) {
        const s = getComputedStyle(node);
        if (s.backgroundImage && s.backgroundImage !== "none") uncertain = true;
        const bg = rgba(s.backgroundColor);
        if (bg.a > 0) layers.push(bg);
        if (bg.a >= 1) break;
        node = node.parentElement;
      }
      return { fg, layers, uncertain, fontSize: parseFloat(cs.fontSize), fontWeight: cs.fontWeight };
    },
    { selector, property },
  );
  if (!raw) return null;
  const bg = compositeLayers(raw.layers);
  const fg = blend(raw.fg, bg);
  return {
    fg: toHex(fg),
    bg: toHex(bg),
    ratio: contrastRatio(fg, bg),
    large: isLargeText(raw.fontSize, raw.fontWeight),
    bgUncertain: raw.uncertain,
  };
}

async function readAx(page, selector) {
  const loc = page.locator(selector).first();
  if (!(await loc.count())) return null;
  const snap = await loc.ariaSnapshot();
  const first = snap.split(/\r?\n/)[0] || "";
  return first.replace(/^\s*-\s*/, "").replace(/:\s*$/, "").trim();
}

async function unionBox(page, selector) {
  return page.evaluate((selector) => {
    const rects = [...document.querySelectorAll(selector)]
      .map((el) => el.getBoundingClientRect())
      .filter((r) => r.width > 0 || r.height > 0);
    if (!rects.length) return null;
    const x1 = Math.min(...rects.map((r) => r.left)) + scrollX;
    const y1 = Math.min(...rects.map((r) => r.top)) + scrollY;
    const x2 = Math.max(...rects.map((r) => r.right)) + scrollX;
    const y2 = Math.max(...rects.map((r) => r.bottom)) + scrollY;
    const doc = document.documentElement;
    return {
      x: x1,
      y: y1,
      width: x2 - x1,
      height: y2 - y1,
      docWidth: Math.max(doc.scrollWidth, doc.clientWidth),
      docHeight: Math.max(doc.scrollHeight, doc.clientHeight),
    };
  }, selector);
}

export function padBox(box, padding) {
  const x = Math.max(0, Math.floor(box.x - padding));
  const y = Math.max(0, Math.floor(box.y - padding));
  const right = Math.min(box.docWidth ?? Infinity, Math.ceil(box.x + box.width + padding));
  const bottom = Math.min(box.docHeight ?? Infinity, Math.ceil(box.y + box.height + padding));
  return { x, y, width: Math.max(1, right - x), height: Math.max(1, bottom - y) };
}

/* 疊外框與尺寸標示（2.5.8）：標籤依序嘗試框上、框下、更外圈，避開已放置的標籤 */
async function overlayTargetSize(page, selector) {
  await page.evaluate((selector) => {
    const placed = [];
    const hit = (a) => placed.some((b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top);
    for (const el of document.querySelectorAll(selector)) {
      const r = el.getBoundingClientRect();
      if (!r.width && !r.height) continue;
      const left = r.left + scrollX;
      const top = r.top + scrollY;
      const box = document.createElement("div");
      box.setAttribute("data-a11y-evidence", "");
      box.style.cssText = `position:absolute;left:${left}px;top:${top}px;width:${r.width}px;height:${r.height}px;outline:2px solid #C2255C;pointer-events:none;z-index:2147483646`;
      document.body.appendChild(box);
      const label = document.createElement("span");
      label.setAttribute("data-a11y-evidence-label", "");
      label.textContent = `${Math.round(r.width)}×${Math.round(r.height)}`;
      label.style.cssText = "position:absolute;font:700 9px/12px system-ui,sans-serif;background:#C2255C;color:#fff;padding:0 2px;white-space:nowrap;pointer-events:none;z-index:2147483647";
      document.body.appendChild(label);
      const w = label.offsetWidth;
      const h = label.offsetHeight;
      const candidates = [top - h - 3, top + r.height + 3, top - 2 * h - 6, top + r.height + h + 6, top - 3 * h - 9, top + r.height + 2 * h + 9];
      let rect = null;
      for (const y of candidates) {
        const c = { left, top: y, right: left + w, bottom: y + h };
        if (!hit(c)) {
          rect = c;
          break;
        }
      }
      rect = rect || { left, top: candidates[0], right: left + w, bottom: candidates[0] + h };
      placed.push(rect);
      label.style.left = `${rect.left}px`;
      label.style.top = `${rect.top}px`;
    }
  }, selector);
}

/* 以鍵盤取得焦點：先程式聚焦再 Shift+Tab、Tab 回來，確保是 focus-visible */
async function keyboardFocus(page, selector) {
  const matches = () => page.evaluate((s) => !!document.activeElement?.matches(s), selector);
  await page.evaluate((s) => document.querySelector(s)?.focus({ preventScroll: true }), selector);
  if (await matches()) {
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    if (await matches()) return true;
  }
  await page.evaluate(() => document.activeElement?.blur());
  for (let i = 0; i < 300; i++) {
    await page.keyboard.press("Tab");
    if (await matches()) return true;
  }
  return false;
}

async function scrollTo(page, crop, vp) {
  return page.evaluate(
    ({ crop, vp }) => {
      const doc = document.documentElement;
      const maxX = Math.max(0, doc.scrollWidth - vp.width);
      const maxY = Math.max(0, doc.scrollHeight - vp.height);
      const clamp = (v, max) => Math.min(max, Math.max(0, v));
      window.scrollTo(
        clamp(crop.x + crop.width / 2 - vp.width / 2, maxX),
        clamp(crop.y + crop.height / 2 - vp.height / 2, maxY),
      );
      return { x: scrollX, y: scrollY };
    },
    { crop, vp },
  );
}

export function unionRect(a, b) {
  const x = Math.min(a.x, b.x);
  const y = Math.min(a.y, b.y);
  return { x, y, width: Math.max(a.x + a.width, b.x + b.width) - x, height: Math.max(a.y + a.height, b.y + b.height) - y };
}

export function intersectRect(...rects) {
  const list = rects.filter(Boolean);
  const x = Math.max(...list.map((r) => r.x));
  const y = Math.max(...list.map((r) => r.y));
  const right = Math.min(...list.map((r) => r.x + r.width));
  const bottom = Math.min(...list.map((r) => r.y + r.height));
  return { x, y, width: Math.max(0, right - x), height: Math.max(0, bottom - y) };
}

const sameRect = (a, b) => a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height;

/* 依狀態截出局部圖與整頁圖；有沿用的 crop 時與本次元素範圍取聯集 */
export async function shoot(context, opts) {
  const { url, selector, state = "default", trigger, mask = [], viewport, padding = 24, crop: fixedCrop, outFile, fullFile, timeout = 60000, wait } = opts;
  const { page, viewport: vp } = await openPage(context, { url, viewport, state, timeout, wait });
  try {
    if (state === "expanded" && trigger) {
      await page.click(trigger);
      await page.waitForTimeout(300);
    }
    if (state === "target-size") await overlayTargetSize(page, selector);
    const box = await unionBox(page, state === "target-size" ? `${selector}, [data-a11y-evidence-label]` : selector);
    if (!box) throw new Error(`找不到可見元素：${selector}`);
    const own = padBox(box, padding);
    const crop = fixedCrop ? unionRect(fixedCrop, own) : own;
    await scrollTo(page, crop, vp);
    if (state === "hover") await page.hover(selector);
    if (state === "focus" && !(await keyboardFocus(page, selector))) {
      throw new Error(`無法以鍵盤 Tab 聚焦：${selector}`);
    }
    const scroll = await page.evaluate(() => ({ x: scrollX, y: scrollY }));
    const masks = mask.map((m) => page.locator(m));
    const shotOpts = { type: "png", animations: "disabled", caret: "hide", scale: "device", mask: masks, maskColor: "#9AA0A6" };
    const inView =
      crop.x >= scroll.x && crop.y >= scroll.y && crop.x + crop.width <= scroll.x + vp.width && crop.y + crop.height <= scroll.y + vp.height;
    fs.mkdirSync(path.dirname(outFile), { recursive: true });
    const clip = inView ? { ...crop, x: crop.x - scroll.x, y: crop.y - scroll.y } : crop;
    const buffer = await page.screenshot({ ...shotOpts, clip, fullPage: !inView, path: outFile });
    const fullRect = inView
      ? { x: Math.round(scroll.x), y: Math.round(scroll.y), width: vp.width, height: vp.height }
      : { x: 0, y: 0, width: box.docWidth, height: box.docHeight };
    if (fullFile) await page.screenshot({ ...shotOpts, fullPage: !inView, path: fullFile });
    return { crop, box, buffer, fullRect, expanded: !!fixedCrop && !sameRect(crop, fixedCrop) };
  } finally {
    await page.close();
  }
}

/* 從整頁圖重新裁切：以 <img> 原尺寸放在 0,0，再用 clip 截取（座標為 CSS px） */
export async function recrop(browser, { fullFile, fullRect, rect, outFile, scale }) {
  const data = fs.readFileSync(fullFile).toString("base64");
  const context = await browser.newContext({ deviceScaleFactor: scale, viewport: { width: Math.ceil(fullRect.width), height: Math.min(Math.ceil(fullRect.height), 4000) } });
  try {
    const page = await context.newPage();
    await page.setContent(
      `<!doctype html><style>html,body{margin:0}img{position:absolute;left:0;top:0;width:${fullRect.width}px;height:${fullRect.height}px}</style><img src="data:image/png;base64,${data}">`,
      { waitUntil: "load" },
    );
    const clip = { x: rect.x - fullRect.x, y: rect.y - fullRect.y, width: rect.width, height: rect.height };
    return await page.screenshot({ type: "png", clip, fullPage: true, scale: "device", path: outFile });
  } finally {
    await context.close();
  }
}

async function measureItem(context, item, { phase, url, viewport, timeout }) {
  const colors = (item.colors || []).filter((c) => c.selector || item.selector);
  const wantAx = !!item.selector && kindsOf(item).includes("structure");
  if (!colors.length && !wantAx) return;
  const { page } = await openPage(context, { url, viewport, state: "default", timeout, wait: item.wait });
  try {
    for (const c of colors) {
      const measured = await readColor(page, c.selector || item.selector, c.property || "color");
      if (!measured) throw new Error(`找不到色彩量測元素：${c.selector || item.selector}`);
      const { large, bgUncertain, ...side } = measured;
      c[phase] = side;
      if (c.large === undefined) c.large = large;
      if (bgUncertain) c.bgUncertain = true;
    }
    if (wantAx) {
      const ax = await readAx(page, item.selector);
      if (ax !== null) item.ax = { ...(item.ax || {}), [phase]: ax };
    }
  } finally {
    await page.close();
  }
}

/* capture 主流程：截圖、量色、ax 快照，寫回 evidence.json */
export async function captureManifest({ manifestPath, phase, baseUrl, envLabel, commit, only, browser: shared, timeout = 60000, log = console.log }) {
  if (!PHASES.includes(phase)) throw new Error(`--phase 必須是 ${PHASES.join("|")}`);
  validateBaseUrl(baseUrl);
  const dir = path.dirname(path.resolve(manifestPath));
  const manifest = loadManifest(manifestPath);
  const warnings = assertValid(manifest);
  warnings.forEach((w) => log(`⚠️  ${w}`));
  const onlySet = only?.length ? new Set(only.map(String)) : null;
  const viewport = { width: 1280, height: 800, ...(manifest.viewport || {}) };
  const padding = manifest.padding ?? 24;
  const failures = [];
  const browser = shared || (await chromium.launch({ headless: true }));
  const scale = manifest.deviceScaleFactor ?? 2;
  manifest.deviceScaleFactor = scale;
  const context = await browser.newContext({ viewport, deviceScaleFactor: scale, reducedMotion: "reduce", bypassCSP: true, ignoreHTTPSErrors: true });
  try {
    for (const item of manifest.items || []) {
      if (onlySet && !onlySet.has(String(item.id))) continue;
      if (item.url === undefined && !item.selector) continue;
      const url = resolveUrl(baseUrl, item.url || "/");
      try {
        await measureItem(context, item, { phase, url, viewport, timeout });
        if (isVisual(item) && item.selector) {
          const names = { ...screenshotNames(item), ...(item.screenshotNames || {}) };
          const full = phase === "before" ? "beforeFull" : "afterFull";
          const res = await shoot(context, {
            url,
            selector: item.selector,
            state: inferState(item),
            trigger: item.trigger,
            mask: [...(manifest.mask || []), ...(item.mask || [])],
            viewport,
            padding: item.padding ?? padding,
            crop: item.crop,
            wait: item.wait,
            outFile: path.join(dir, names[phase]),
            fullFile: path.join(dir, names[full]),
            timeout,
          });
          item.fullRect = { ...(item.fullRect || {}), [phase]: res.fullRect };
          item.screenshots = { ...(item.screenshots || {}), [phase]: names[phase], [full]: names[full] };
          const other = phase === "before" ? "after" : "before";
          const otherFull = item.screenshots[`${other}Full`] && path.join(dir, item.screenshots[`${other}Full`]);
          const otherRect = item.fullRect[other];
          if (res.expanded && otherFull && otherRect && fs.existsSync(otherFull) && item.screenshots[other]) {
            const rect = intersectRect(res.crop, res.fullRect, otherRect);
            const prev = item.crop;
            await recrop(browser, { fullFile: path.join(dir, names[full]), fullRect: res.fullRect, rect, outFile: path.join(dir, names[phase]), scale });
            await recrop(browser, { fullFile: otherFull, fullRect: otherRect, rect, outFile: path.join(dir, item.screenshots[other]), scale });
            item.crop = rect;
            log(`ℹ️  ${item.id} 裁切框由 ${prev.width}×${prev.height} 擴大為 ${rect.width}×${rect.height}，已重新裁切修改前／後`);
          } else {
            if (res.expanded) log(`⚠️  ${item.id} 裁切框擴大，但缺另一階段整頁圖，請重跑 ${other}`);
            item.crop = res.crop;
          }
        }
        log(`✅ ${item.id} ${item.title}`);
      } catch (e) {
        failures.push({ id: item.id, error: e.message });
        log(`❌ ${item.id} ${item.title}：${e.message}`);
      }
    }
    if (phase === "after") {
      for (const r of manifest.reply || []) {
        if (onlySet && !onlySet.has(String(r.id))) continue;
        for (const [j, cur] of (r.current || []).entries()) {
          if (!cur.selector) continue;
          const rel = currentShotName(r, j);
          try {
            await shoot(context, {
              url: resolveUrl(baseUrl, cur.url || "/"),
              selector: cur.selector,
              state: cur.state || "default",
              trigger: cur.trigger,
              mask: [...(manifest.mask || []), ...(cur.mask || [])],
              viewport,
              padding: cur.padding ?? padding,
              wait: cur.wait,
              outFile: path.join(dir, rel),
              timeout,
            });
            cur.screenshot = rel;
            log(`✅ 回覆 ${r.id}：${cur.caption || j + 1}`);
          } catch (e) {
            failures.push({ id: `${r.id}/${j + 1}`, error: e.message });
            log(`❌ 回覆 ${r.id}：${cur.caption || j + 1}：${e.message}`);
          }
        }
      }
    }
  } finally {
    await context.close();
    if (!shared) await browser.close();
  }
  manifest.environments = manifest.environments || {};
  manifest.environments[phase] = {
    ...(manifest.environments[phase] || {}),
    label: envLabel || manifest.environments[phase]?.label || (phase === "before" ? "修改前版本" : "修改後版本"),
    baseUrl,
    ...(commit ? { commit } : {}),
    capturedAt: new Date().toISOString(),
  };
  saveManifest(manifestPath, manifest);
  return { manifest, failures };
}
