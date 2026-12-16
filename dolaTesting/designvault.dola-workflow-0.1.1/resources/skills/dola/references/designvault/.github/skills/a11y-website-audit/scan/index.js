/**
 * CLI Index: 掃描進入點
 *
 * 依 --standard 決定啟用哪些規則來源，並把所有已啟用來源的結果合併成單一報告。
 */

import { AccessibilityScanner } from "./scanner.js";
import OfficialAccessibilityEvaluator from "./official-evaluator.js";
import { Formatter } from "./formatter.js";
import { axeRulesForLevel, buildManualAudit, loadTwSpec } from "./tw-spec.js";
import {
  normalizeAxeViolation,
  normalizeTwViolation,
  normalizeZHResult,
  computeStatistics,
} from "./normalize.js";

/** --standard 值 → 啟用的來源 */
const STANDARD_SOURCES = {
  tw: { axe: true, tw: true, zh: true },
  wcag: { axe: true, tw: false, zh: false },
  zh: { axe: false, tw: false, zh: true },
  all: { axe: true, tw: true, zh: true },
};

export const VALID_STANDARDS = Object.keys(STANDARD_SOURCES);

export function resolveSources(standard = "tw") {
  const sources = STANDARD_SOURCES[standard];
  if (!sources) {
    throw new Error(
      `不支援的 --standard 值：${standard}（可用：${VALID_STANDARDS.join(" | ")}）`,
    );
  }
  return { ...sources };
}

export async function runScan(options = {}) {
  let scanner = null;
  try {
    const standard = options.standard || "tw";
    const sources = resolveSources(standard);
    const level = options.wcagLevel || "AA";

    scanner = new AccessibilityScanner({
      ...options,
      wcagLevel: level,
      sources,
      extraAxeRules: sources.tw ? axeRulesForLevel(level) : [],
    });
    const rawResults = await scanner.scan();

    const violations = [];
    const conventionChecks = [];
    const failedSources = [...(rawResults.failedSources || [])];
    let rulesRun = 0;
    let passed = 0;
    let components = null;

    // 來源 1：axe-core（WCAG 規則，標上對應的 115.05 檢測碼）
    if (sources.axe && rawResults.axe) {
      violations.push(
        ...rawResults.wcagViolations.map((v) => normalizeAxeViolation(v, { level })),
      );
      rulesRun += rawResults.axe.rulesRun;
      passed += rawResults.axe.passes.length;
    }

    // 來源 2：115.05 自建檢查（axe 未涵蓋的 C 碼）
    if (sources.tw && scanner.page) {
      try {
        const tw = await new OfficialAccessibilityEvaluator().evaluate(scanner.page, level);
        violations.push(...tw.violations.map(normalizeTwViolation));
        rulesRun += tw.checksRun - tw.errors.length;
        passed += tw.passes.length;
        components = tw.components;
        for (const e of tw.errors) {
          failedSources.push({ source: `tw:${e.code}`, error: e.error });
        }
      } catch (e) {
        console.warn(`115.05 自建檢查失敗：${e.message}`);
        failedSources.push({ source: "tw", error: e.message });
      }
    }

    // 來源 3：驗收慣例（非 115.05 條文）；未構成違規者列為待人工確認
    if (sources.zh) {
      for (const r of rawResults.twViolations || []) {
        const normalized = normalizeZHResult(r);
        if (normalized) {
          violations.push(normalized);
        } else if (r.manualCheckRequired || r.automated === false) {
          conventionChecks.push({
            id: r.id,
            title: r.title,
            description: r.description,
            instructions: r.instructions || "",
            estimatedTime: r.estimatedTime || "",
          });
        }
      }
    }

    const statistics = computeStatistics(violations, { rulesRun, passed });
    const spec = loadTwSpec();
    const ranStandardChecks = sources.axe || sources.tw;

    const evaluatedResults = {
      url: rawResults.url,
      scannedAt: rawResults.scannedAt,
      wcagLevel: level,
      standard,
      spec: {
        name: spec.standard,
        version: spec.version,
        publisher: spec.publisher,
        basedOn: spec.basedOn.name,
      },
      axeVersion: rawResults.axe?.version || null,
      compliant: ranStandardChecks
        ? statistics.total === 0 && failedSources.length === 0
        : null,
      violations,
      conventionChecks,
      manualAudit: sources.tw ? buildManualAudit(level, components) : null,
      failedSources,
      statistics,
    };

    const formatter = new Formatter(options.format || "markdown");
    return {
      success: true,
      data: evaluatedResults,
      report: formatter.format(evaluatedResults),
    };
  } catch (error) {
    return {
      success: false,
      error: error.message,
    };
  } finally {
    if (scanner) {
      await scanner.cleanup().catch(() => {});
    }
  }
}

export { AccessibilityScanner };
export default runScan;
