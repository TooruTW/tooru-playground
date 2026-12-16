/* normalize.js：三種來源統一形狀、WCAG 準則解析、台灣檢測碼標註 */

import assert from "node:assert/strict";
import test from "node:test";
import {
  extractWcagCriteria,
  normalizeAxeViolation,
  normalizeTwViolation,
  normalizeZHResult,
  computeStatistics,
} from "../scan/normalize.js";

test("WCAG 準則解析：wcag1412 → 1.4.12，忽略 wcag2a／wcag21aa 等級 tag", () => {
  assert.deepEqual(extractWcagCriteria(["wcag2a", "wcag1412"]), ["1.4.12"]);
  assert.deepEqual(extractWcagCriteria(["wcag21aa", "wcag143"]), ["1.4.3"]);
  assert.deepEqual(extractWcagCriteria(["wcag244", "wcag412"]), ["2.4.4", "4.1.2"]);
  assert.deepEqual(extractWcagCriteria(["wcag2aa", "best-practice"]), []);
  assert.deepEqual(extractWcagCriteria(undefined), []);
});

test("axe 違規標上台灣檢測碼，id 以檢測碼優先", () => {
  const v = normalizeAxeViolation({
    id: "image-alt",
    impact: "critical",
    help: "Images must have alternative text",
    description: "desc",
    tags: ["wcag2a", "wcag111"],
    nodes: [{ html: "<img>", target: ["img"] }],
    helpUrl: "https://example.test/rule",
  });

  assert.equal(v.id, "HM1110100C");
  assert.deepEqual(v.checkCodes, ["HM1110100C"]);
  assert.equal(v.rule, "image-alt");
  assert.equal(v.wcag, "1.1.1");
  assert.equal(v.severity, "High");
  assert.equal(v.affectedCount, 1);
  assert.match(v.twMessage, /HM1110100C：/);
});

test("對不到檢測碼的 axe 違規只列 WCAG 編號", () => {
  const v = normalizeAxeViolation({
    id: "color-contrast",
    impact: "serious",
    tags: ["wcag2aa", "wcag143"],
    nodes: [],
  });
  assert.equal(v.id, "color-contrast");
  assert.deepEqual(v.checkCodes, []);
  assert.equal(v.wcag, "1.4.3");
});

test("檢測碼依 --level 篩選：A 級不標 AA 碼", () => {
  const raw = { id: "valid-lang", impact: "serious", tags: ["wcag2aa", "wcag312"], nodes: [] };
  assert.deepEqual(normalizeAxeViolation(raw, { level: "A" }).checkCodes, []);
  assert.deepEqual(normalizeAxeViolation(raw, { level: "AA" }).checkCodes, ["HM2310200C"]);
});

test("impact → 嚴重度：minor 為 Low、moderate 為 Medium", () => {
  assert.equal(normalizeAxeViolation({ id: "x", impact: "minor" }).severity, "Low");
  assert.equal(normalizeAxeViolation({ id: "x", impact: "moderate" }).severity, "Medium");
});

test("自建檢查違規 → 正規化", () => {
  const v = normalizeTwViolation({
    code: "HM1110106C",
    sc: "1.1.1",
    title: "空替代文字的圖片不得有 title 屬性",
    message: "m",
    severity: "Medium",
    fixSuggestion: "f",
    issues: [{ element: "<img alt='' title='x'>", target: "img" }],
  });
  assert.equal(v.id, "HM1110106C");
  assert.equal(v.source, "tw");
  assert.equal(v.wcag, "1.1.1");
  assert.equal(v.affectedCount, 1);
});

test("ZH：violation / foundIssues / violations 三種表達都構成違規", () => {
  assert.equal(normalizeZHResult({ id: "ZH-05", violation: true }).affectedCount, 1);
  assert.equal(normalizeZHResult({ id: "ZH-02", foundIssues: ["a", "b"] }).affectedCount, 2);
  assert.equal(
    normalizeZHResult({ id: "ZH-04", violations: [{ message: "x" }] }).affectedCount,
    1,
  );
  assert.equal(
    normalizeZHResult({ id: "ZH-06", foundIssues: [{ issue: "表單缺少標籤" }] }).details[0].element,
    "表單缺少標籤",
  );
});

test("ZH：純人工項與空陣列不算違規", () => {
  assert.equal(normalizeZHResult({ id: "ZH-01", automated: false, manualCheckRequired: true }), null);
  assert.equal(normalizeZHResult({ id: "ZH-04", violations: [] }), null);
  assert.equal(normalizeZHResult({ id: "ZH-03", violation: false }), null);
});

test("statistics：total 不含驗收慣例，Pass 取自通過數", () => {
  const stats = computeStatistics(
    [
      { severity: "High", source: "axe", automated: true },
      { severity: "Medium", source: "tw", automated: true },
      { severity: "Low", source: "zh", automated: true },
    ],
    { rulesRun: 40, passed: 37 },
  );
  assert.equal(stats.total, 2);
  assert.equal(stats.conventions, 1);
  assert.equal(stats.rulesRun, 40);
  assert.deepEqual(stats.bySeverity, { High: 1, Medium: 1, Low: 0, Pass: 37 });
  assert.deepEqual(stats.bySource, { axe: 1, tw: 1, zh: 1 });
});

test("statistics：thirdParty 累計第三方規則數，不影響 total", () => {
  const withSummary = (n) => ({ source: "tw", severity: "Medium", automated: true, summary: { thirdParty: n } });
  const stats = computeStatistics([withSummary(3), withSummary(2), { source: "tw", severity: "Low", automated: true }]);
  assert.equal(stats.thirdParty, 5);
  assert.equal(stats.total, 3);
});
