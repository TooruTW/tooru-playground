/* 網站無障礙規範 115.05 規則檔、C 碼對應表與人工稽核清單 */

import { readFileSync } from "node:fs";

const SPEC_URL = new URL(
  "../../a11y/scan/references/tw-accessibility-115.05.json",
  import.meta.url,
);
const MAP_URL = new URL("./rules/tw-check-code-axe-map.json", import.meta.url);

export const SPEC_DISPLAY_PATH =
  ".github/skills/a11y/scan/references/tw-accessibility-115.05.json";

const LEVEL_RANK = { A: 1, AA: 2, AAA: 3 };

/* 準則編號前綴 → 需要的頁面元件（未偵測到時略過該準則的人工稽核） */
const COMPONENT_GATES = [
  { prefix: "1.1.", component: "nonText" },
  { prefix: "1.2.", component: "media" },
  { prefix: "1.3.5", component: "form" },
  { prefix: "3.3.", component: "form" },
];

let specCache = null;
let mapCache = null;

export function loadTwSpec() {
  if (!specCache) specCache = JSON.parse(readFileSync(SPEC_URL, "utf-8"));
  return specCache;
}

export function loadCheckCodeMap() {
  if (!mapCache) mapCache = JSON.parse(readFileSync(MAP_URL, "utf-8"));
  return mapCache;
}

export function levelIncludes(selected, level) {
  return (LEVEL_RANK[level] || 99) <= (LEVEL_RANK[selected] || 2);
}

export function getCheckCode(code) {
  return loadTwSpec().checkCodes.find((c) => c.code === code) || null;
}

/* axe 規則 id → 等級範圍內的 C 碼 */
export function checkCodesForAxeRule(ruleId, level = "AA") {
  const { axe } = loadCheckCodeMap();
  return Object.entries(axe)
    .filter(([, rules]) => rules.includes(ruleId))
    .map(([code]) => code)
    .filter((code) => {
      const c = getCheckCode(code);
      return c && levelIncludes(level, c.level);
    });
}

/* 等級範圍內 C 碼對應的 axe 規則（含 best-practice，需額外啟用） */
export function axeRulesForLevel(level = "AA") {
  const { axe } = loadCheckCodeMap();
  const ids = new Set();
  for (const [code, rules] of Object.entries(axe)) {
    const c = getCheckCode(code);
    if (c && levelIncludes(level, c.level)) rules.forEach((r) => ids.add(r));
  }
  return [...ids];
}

/* 等級範圍內未自動化的 C 碼 */
export function unmappedCheckCodes(level = "AA") {
  return loadCheckCodeMap()
    .unmapped.map(getCheckCode)
    .filter((c) => c && levelIncludes(level, c.level));
}

/* 依等級與頁面元件產生人工稽核（E 碼）清單 */
export function buildManualAudit(level = "AA", components = null) {
  const spec = loadTwSpec();
  const criteria = [];
  const skipped = [];

  for (const sc of spec.successCriteria) {
    if (sc.removed) continue;
    const codes = spec.auditCodes.filter(
      (e) => e.sc === sc.id && levelIncludes(level, e.level),
    );
    if (codes.length === 0) continue;
    const gate = COMPONENT_GATES.find((g) => sc.id.startsWith(g.prefix));
    if (gate && components && components[gate.component] === false) {
      skipped.push({ sc: sc.id, title: sc.title, reason: gate.component });
      continue;
    }
    criteria.push({
      sc: sc.id,
      title: sc.title,
      level: sc.level,
      auditCodes: codes.map((e) => e.code),
    });
  }

  return {
    level,
    source: SPEC_DISPLAY_PATH,
    totalCriteria: criteria.length,
    totalAuditCodes: criteria.reduce((n, c) => n + c.auditCodes.length, 0),
    criteria,
    skipped,
    unmappedCheckCodes: unmappedCheckCodes(level).map((c) => ({
      code: c.code,
      sc: c.sc,
      level: c.level,
      message: c.message,
    })),
  };
}
