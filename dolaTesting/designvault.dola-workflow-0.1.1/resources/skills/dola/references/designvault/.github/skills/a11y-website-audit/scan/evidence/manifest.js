/* evidence.json 讀寫、驗證、檔名與判定規則 */

import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { parseColor } from "./contrast.js";

export const MANIFEST_VERSION = 1;
export const MODES = ["improvement", "reply"];
export const KINDS = ["visual", "color", "structure"];
export const STATES = ["default", "focus", "hover", "target-size", "reflow-320", "text-spacing", "expanded"];
export const RESULTS = ["pass", "fail", "unknown"];

/* 依準則推定截圖狀態 */
const STATE_BY_WCAG = {
  "1.4.3": "default",
  "1.4.6": "default",
  "1.4.11": "default",
  "2.4.7": "focus",
  "2.4.11": "focus",
  "2.4.13": "focus",
  "1.4.13": "hover",
  "2.5.8": "target-size",
  "1.4.10": "reflow-320",
  "1.4.12": "text-spacing",
};

export const VISUAL_FIX_TYPES = ["🎨", "🏗️", "🏗"];

export function kindsOf(item) {
  return Array.isArray(item?.kind) ? item.kind : [item?.kind].filter(Boolean);
}

export function isVisual(item) {
  return kindsOf(item).includes("visual");
}

/* 依修復類型或準則判斷應附截圖、但 kind 未標 visual 的項目 */
export function shouldBeVisual(item) {
  if (isVisual(item)) return false;
  if (VISUAL_FIX_TYPES.includes(item.fixType)) return true;
  return wcagList(item).some((w) => w in STATE_BY_WCAG);
}

function wcagList(item) {
  return String(item?.wcag || "")
    .split(/[,，、\s]+/)
    .filter(Boolean);
}

export function inferState(item) {
  if (item.state) return item.state;
  if (item.trigger) return "expanded";
  if (/^TW-0[12]$/i.test(String(item.checkCode || ""))) return "focus";
  for (const w of wcagList(item)) if (STATE_BY_WCAG[w]) return STATE_BY_WCAG[w];
  return "default";
}

/* 檔名：去「・」與空白、移除檔名非法字元 */
export function safeName(value) {
  return String(value ?? "")
    .replace(/[・·\s]+/g, "")
    .replace(/[\\/:*?"<>|\p{Cc}]+/gu, "")
    .replace(/^\.+/, "")
    .slice(0, 80);
}

export function screenshotNames(item) {
  const base = `${safeName(item.id)}-${safeName(item.title)}`;
  return {
    before: `screenshots/${base}_修改前.png`,
    after: `screenshots/${base}_修改後.png`,
    beforeFull: `screenshots/${base}_修改前_full.png`,
    afterFull: `screenshots/${base}_修改後_full.png`,
  };
}

export function currentShotName(reply, index) {
  const caption = reply.current?.[index]?.caption || String(index + 1);
  return `screenshots/R${safeName(reply.id)}-${index + 1}-${safeName(reply.title)}_${safeName(caption)}.png`;
}

export function todayString(date = new Date()) {
  const p = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`;
}

export function createManifest({ mode, project, site, scope, scopeBasis, standard = "tw", level = "AA", date = todayString() }) {
  const manifest = {
    version: MANIFEST_VERSION,
    mode,
    project: { name: project, site: site || project, scope, scopeBasis: scopeBasis || "", standard, level },
    date,
    environments: {},
    kpi: { filesChanged: null, pagesChecked: null, newIssues: null },
    viewport: { width: 1280, height: 800 },
    padding: 24,
    mask: [],
  };
  if (mode === "reply") manifest.reply = [];
  else manifest.items = [];
  return manifest;
}

export function defaultOutDir(cwd, { project, scope, mode, date = todayString() }) {
  const suffix = mode === "reply" ? "-reply" : "";
  return path.join(cwd, "output", "a11y", `${date}_${safeName(project)}-${safeName(scope)}${suffix}`);
}

export function loadManifest(file) {
  const raw = fs.readFileSync(file, "utf-8").replace(/^\uFEFF/, "");
  try {
    return JSON.parse(raw);
  } catch (e) {
    throw new Error(`evidence.json 不是合法 JSON：${e.message}`, { cause: e });
  }
}

export function saveManifest(file, manifest) {
  fs.writeFileSync(file, `${JSON.stringify(manifest, null, 2)}\n`, "utf-8");
}

function checkSide(side, where, errors) {
  if (!side) return;
  for (const key of ["fg", "bg"]) {
    if (side[key] !== undefined && side[key] !== null && !parseColor(side[key])) {
      errors.push(`${where}.${key} 不是可辨識的色碼：${side[key]}`);
    }
  }
  if (side.ratio !== undefined && side.ratio !== null && typeof side.ratio !== "number") {
    errors.push(`${where}.ratio 必須是數字`);
  }
}

/* 驗證 evidence.json，回傳 errors（阻擋）與 warnings（提醒） */
export function validateManifest(m) {
  const errors = [];
  const warnings = [];
  if (!m || typeof m !== "object") return { errors: ["evidence.json 內容必須是物件"], warnings };
  if (m.version !== MANIFEST_VERSION) errors.push(`version 必須是 ${MANIFEST_VERSION}`);
  if (!MODES.includes(m.mode)) errors.push(`mode 必須是 ${MODES.join("|")}`);
  if (!m.project?.name) errors.push("project.name 必填");
  if (m.project && m.project.scope && !["front", "all"].includes(m.project.scope)) {
    warnings.push(`project.scope 建議為 front|all，目前為 ${m.project.scope}`);
  }
  if (m.viewport && !(m.viewport.width > 0 && m.viewport.height > 0)) errors.push("viewport.width／height 必須為正數");
  if (m.mask && !Array.isArray(m.mask)) errors.push("mask 必須是 selector 陣列");

  if (m.mode === "improvement") {
    if (!Array.isArray(m.items)) errors.push("improvement 模式需要 items 陣列");
    const ids = new Set();
    (m.items || []).forEach((item, i) => {
      const where = `items[${i}]${item?.id ? `（${item.id}）` : ""}`;
      if (!item?.id) errors.push(`${where}.id 必填`);
      else if (ids.has(String(item.id))) errors.push(`${where}.id 重複`);
      else ids.add(String(item.id));
      if (!item?.title) errors.push(`${where}.title 必填`);
      const kinds = kindsOf(item);
      if (!kinds.length || kinds.some((k) => !KINDS.includes(k))) errors.push(`${where}.kind 必須是 ${KINDS.join("|")}`);
      if (item.state && !STATES.includes(item.state)) errors.push(`${where}.state 必須是 ${STATES.join("|")}`);
      if (item.result && !RESULTS.includes(item.result)) errors.push(`${where}.result 必須是 ${RESULTS.join("|")}`);
      if (inferState(item) === "expanded" && !item.trigger) errors.push(`${where} state=expanded 需要 trigger selector`);
      if (isVisual(item) && !(item.selector && item.url !== undefined) && !item.screenshots?.after) {
        warnings.push(`${where} 為 visual 但缺 url／selector，capture 無法截圖`);
      }
      if (shouldBeVisual(item)) warnings.push(`${where} 依修復類型或準則應附截圖，但 kind 未標 visual`);
      if (kinds.includes("structure") && !item.structure) warnings.push(`${where} 為 structure 但缺 structure 欄位`);
      if (item.colors !== undefined && !Array.isArray(item.colors)) errors.push(`${where}.colors 必須是陣列`);
      (Array.isArray(item.colors) ? item.colors : []).forEach((c, j) => {
        checkSide(c.before, `${where}.colors[${j}].before`, errors);
        checkSide(c.after, `${where}.colors[${j}].after`, errors);
      });
    });
  }

  if (m.mode === "reply") {
    if (!Array.isArray(m.reply)) errors.push("reply 模式需要 reply 陣列");
    (m.reply || []).forEach((r, i) => {
      const where = `reply[${i}]${r?.id ? `（${r.id}）` : ""}`;
      if (!r?.id) errors.push(`${where}.id 必填`);
      if (!r?.title) errors.push(`${where}.title 必填`);
      if (r.clientImages !== undefined && !Array.isArray(r.clientImages)) errors.push(`${where}.clientImages 必須是陣列`);
      if (r.current !== undefined && !Array.isArray(r.current)) errors.push(`${where}.current 必須是陣列`);
      (r.clientImages || []).forEach((img, j) => {
        if (!img?.src) errors.push(`${where}.clientImages[${j}].src 必填`);
      });
    });
  }
  return { errors, warnings };
}

export function assertValid(m) {
  const { errors, warnings } = validateManifest(m);
  if (errors.length) {
    const err = new Error(`evidence.json 驗證失敗：\n- ${errors.join("\n- ")}`);
    err.errors = errors;
    throw err;
  }
  return warnings;
}

/* 修改後截圖是否存在（欄位有值且檔案在） */
export function hasAfterShot(item, dir) {
  const rel = item.screenshots?.after;
  return !!rel && fs.existsSync(path.resolve(dir, rel));
}

/* 判定：visual 缺修改後截圖一律 unknown */
export function effectiveResult(item, dir) {
  if (isVisual(item) && !hasAfterShot(item, dir)) return "unknown";
  return item.result || null;
}

/* 給 gate 用：列出缺修改後截圖的 visual 項目並把 result 設為 unknown */
export function checkManifest(m, dir) {
  const missing = [];
  for (const item of m.items || []) {
    if (isVisual(item) && !hasAfterShot(item, dir)) {
      missing.push(item);
      item.result = "unknown";
    }
  }
  return missing;
}

function findRepoRoot(start) {
  let dir = path.resolve(start);
  for (;;) {
    if (fs.existsSync(path.join(dir, ".git"))) return dir;
    const parent = path.dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

function gitignoreHasOutput(root) {
  const file = path.join(root, ".gitignore");
  if (!fs.existsSync(file)) return false;
  return fs
    .readFileSync(file, "utf-8")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .some((l) => /^\/?(\*\*\/)?output(\/(\*\*?)?)?$/.test(l));
}

/* 檢查輸出目錄所在專案是否忽略 output/；只回傳提醒，不改檔 */
export function gitignoreReminder(outDir) {
  const root = findRepoRoot(outDir);
  if (!root) return null;
  const rel = path.relative(root, path.resolve(outDir)) || ".";
  const probe = spawnSync("git", ["-C", root, "check-ignore", "-q", rel], { encoding: "utf-8" });
  const ignored = probe.status === 0 ? true : probe.status === 1 ? false : gitignoreHasOutput(root);
  if (ignored) return null;
  return `提醒：${root} 的 .gitignore 未忽略 output/（${rel.replace(/\\/g, "/")} 會被 git 追蹤）。報告內含截圖，建議在該專案 .gitignore 加入 output/；本工具不會自動修改。`;
}
