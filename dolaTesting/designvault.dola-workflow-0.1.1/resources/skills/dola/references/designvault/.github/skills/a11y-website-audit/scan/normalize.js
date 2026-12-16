/**
 * Normalize: 把三種規則來源的產出統一成同一個 violation 形狀
 *
 *   - axe : axe-core 違規，依 C 碼對應表標上台灣檢測碼
 *   - tw  : 115.05 自建檢查（axe 未涵蓋的 C 碼）
 *   - zh  : 驗收慣例檢查（非 115.05 條文）
 */

import { checkCodesForAxeRule, getCheckCode } from "./tw-spec.js";

/** 嚴重度值域 */
export const SEVERITY = { HIGH: "High", MEDIUM: "Medium", LOW: "Low", PASS: "Pass" };

/** axe-core / ZH impact → 嚴重度 */
const IMPACT_TO_SEVERITY = {
  critical: SEVERITY.HIGH,
  serious: SEVERITY.HIGH,
  moderate: SEVERITY.MEDIUM,
  minor: SEVERITY.LOW,
};

function makeViolation(fields) {
  const checkCodes = fields.checkCodes || [];
  return {
    id: fields.id,
    source: fields.source,
    checkCodes,
    wcag: fields.wcag || "-",
    rule: fields.rule || fields.id,
    title: fields.title || fields.id,
    description: fields.description || "",
    twMessage: fields.twMessage || "",
    severity: fields.severity || SEVERITY.MEDIUM,
    automated: fields.automated !== false,
    affectedCount: fields.affectedCount || 0,
    fixSuggestion: fields.fixSuggestion || "",
    helpUrl: fields.helpUrl || "",
    note: fields.note || "",
    details: fields.details || [],
    manualInstructions: fields.manualInstructions || "",
    exampleIssues: fields.exampleIssues || [],
    unit: fields.unit || "elements",
    summary: fields.summary || null,
  };
}

/** axe tags → WCAG 成功準則編號（wcag1412 → 1.4.12；忽略 wcag2a 等級 tag） */
export function extractWcagCriteria(tags) {
  if (!Array.isArray(tags)) return [];
  return tags
    .map((t) => /^wcag(\d)(\d)(\d+)$/.exec(t))
    .filter(Boolean)
    .map((m) => `${m[1]}.${m[2]}.${Number(m[3])}`);
}

function twMessageFor(codes) {
  return codes
    .map((code) => getCheckCode(code))
    .filter(Boolean)
    .map((c) => `${c.code}：${c.message}`)
    .join("；");
}

/** axe-core 違規 → 正規化 */
export function normalizeAxeViolation(v, { level = "AA" } = {}) {
  const checkCodes = checkCodesForAxeRule(v.id, level);
  const tagged = extractWcagCriteria(v.tags);
  const criteria = tagged.length
    ? tagged
    : [...new Set(checkCodes.map((code) => getCheckCode(code)?.sc).filter(Boolean))];
  return makeViolation({
    id: checkCodes[0] || v.id,
    source: "axe",
    checkCodes,
    wcag: criteria.length ? criteria.join(", ") : "-",
    rule: v.id,
    title: v.help || v.id,
    description: v.description,
    twMessage: twMessageFor(checkCodes),
    severity: IMPACT_TO_SEVERITY[v.impact] || SEVERITY.MEDIUM,
    affectedCount: Array.isArray(v.nodes) ? v.nodes.length : 0,
    helpUrl: v.helpUrl || "",
    details: Array.isArray(v.nodes)
      ? v.nodes.slice(0, 20).map((n) => ({
          element: n.html,
          target: (n.target || []).join(" "),
          ...(n.failureSummary ? { summary: n.failureSummary } : {}),
        }))
      : [],
  });
}

/** 115.05 自建檢查違規 → 正規化 */
export function normalizeTwViolation(v) {
  return makeViolation({
    id: v.code,
    source: "tw",
    checkCodes: [v.code],
    wcag: v.sc,
    rule: v.code,
    title: v.title,
    description: v.message,
    twMessage: twMessageFor([v.code]),
    severity: v.severity,
    affectedCount: v.issues.length,
    fixSuggestion: v.fixSuggestion,
    note: v.note,
    details: v.issues.slice(0, 20),
    unit: v.unit,
    summary: v.summary,
  });
}

/**
 * ZH 驗收慣例結果 → 正規化（僅在該筆確實構成違規時回傳，否則回傳 null）
 */
export function normalizeZHResult(r) {
  const issues = collectZHIssues(r);
  if (!issues.hasViolation) return null;

  return makeViolation({
    id: r.id,
    source: "zh",
    wcag: "-",
    rule: r.id,
    title: r.title,
    description: r.description,
    severity: IMPACT_TO_SEVERITY[r.impact] || SEVERITY.MEDIUM,
    automated: r.automated === true,
    affectedCount: issues.count,
    manualInstructions: r.instructions || "",
    exampleIssues: r.exampleIssues || [],
    details: issues.details,
  });
}

function collectZHIssues(r) {
  if (r.violation === true) {
    return { hasViolation: true, count: 1, details: [] };
  }
  if (Array.isArray(r.foundIssues) && r.foundIssues.length > 0) {
    return {
      hasViolation: true,
      count: r.foundIssues.length,
      details: r.foundIssues.map((i) => ({
        element: typeof i === "string" ? i : i.issue || JSON.stringify(i),
        target: "",
      })),
    };
  }
  if (Array.isArray(r.violations) && r.violations.length > 0) {
    return {
      hasViolation: true,
      count: r.violations.length,
      details: r.violations.map((i) => ({
        element: i.message || String(i),
        target: i.xpath || "",
      })),
    };
  }
  return { hasViolation: false, count: 0, details: [] };
}

/**
 * 計算 statistics；total 只計 115.05／WCAG 違規，驗收慣例另計 conventions
 */
export function computeStatistics(violations, { rulesRun = 0, passed = 0 } = {}) {
  const stats = {
    total: 0,
    conventions: 0,
    rulesRun,
    bySeverity: { High: 0, Medium: 0, Low: 0, Pass: passed },
    bySource: { axe: 0, tw: 0, zh: 0 },
    byAutomated: { automated: 0, manual: 0 },
    thirdParty: 0,
  };

  for (const v of violations) {
    if (stats.bySource[v.source] !== undefined) stats.bySource[v.source]++;
    if (v.source === "zh") {
      stats.conventions++;
      continue;
    }
    stats.total++;
    stats.thirdParty += v.summary?.thirdParty || 0;
    if (stats.bySeverity[v.severity] !== undefined && v.severity !== SEVERITY.PASS) {
      stats.bySeverity[v.severity]++;
    }
    if (v.automated) stats.byAutomated.automated++;
    else stats.byAutomated.manual++;
  }

  return stats;
}
