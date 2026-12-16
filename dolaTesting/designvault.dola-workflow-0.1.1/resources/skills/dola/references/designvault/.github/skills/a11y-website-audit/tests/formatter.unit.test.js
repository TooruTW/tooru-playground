/* Formatter：Markdown / JSON 報告 */

import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { Formatter, violationHeading } from "../scan/formatter.js";
import { buildManualAudit } from "../scan/tw-spec.js";

function baseResults(overrides = {}) {
  return {
    url: "https://example.test",
    scannedAt: "2026-01-01T00:00:00.000Z",
    wcagLevel: "AA",
    standard: "tw",
    spec: { name: "網站無障礙規範", version: "115.05", publisher: "數位發展部", basedOn: "WCAG 2.2" },
    axeVersion: "4.14.0",
    compliant: true,
    violations: [],
    conventionChecks: [],
    manualAudit: null,
    failedSources: [],
    statistics: {
      total: 0,
      conventions: 0,
      rulesRun: 10,
      bySeverity: { High: 0, Medium: 0, Low: 0, Pass: 10 },
      bySource: { axe: 0, tw: 0, zh: 0 },
    },
    ...overrides,
  };
}

const axeViolation = {
  id: "HM1110100C",
  source: "axe",
  checkCodes: ["HM1110100C"],
  wcag: "1.1.1",
  rule: "image-alt",
  title: "圖片缺少替代文字",
  severity: "High",
  affectedCount: 2,
  details: [{ element: "<img src='a.png'>", target: "img" }],
};

describe("violationHeading", () => {
  test("先列台灣檢測碼再列 WCAG", () => {
    assert.equal(violationHeading(axeViolation), "HM1110100C｜WCAG 1.1.1 — 圖片缺少替代文字");
  });

  test("對不到檢測碼時只列 WCAG", () => {
    assert.equal(
      violationHeading({ checkCodes: [], wcag: "1.4.3", title: "對比不足" }),
      "WCAG 1.4.3 — 對比不足",
    );
  });
});

describe("Formatter#formatMarkdown", () => {
  test("標示 115.05 依據、等級與 axe 版本", () => {
    const out = new Formatter().format(baseResults());
    assert.match(out, /^# 無障礙審查報告 — 網站無障礙規範 115\.05/);
    assert.match(out, /數位發展部《網站無障礙規範》115\.05 版（依 WCAG 2\.2）/);
    assert.match(out, /\*\*檢測等級\*\*：AA（含 A）/);
    assert.match(out, /axe-core\*\*：4\.14\.0/);
    assert.match(out, /https:\/\/accessibility\.moda\.gov\.tw\//);
  });

  test("compliant 依等級顯示，且提醒人工稽核", () => {
    const ok = new Formatter().formatMarkdown(baseResults({ wcagLevel: "A" }));
    assert.match(ok, /自動檢測未發現 A 級違規/);
    const bad = new Formatter().formatMarkdown(baseResults({ compliant: false }));
    assert.match(bad, /不符合 AA 級/);
  });

  test("failedSources 非空時標為無法判定，不得像通過", () => {
    const out = new Formatter().formatMarkdown(
      baseResults({ compliant: false, failedSources: [{ source: "axe", error: "boom" }] }),
    );
    assert.match(out, /無法判定/);
    assert.match(out, /`axe`：boom/);
    assert.doesNotMatch(out, /未發現/);
  });

  test("違規依 High/Medium/Low 分區，空區塊不出現", () => {
    const out = new Formatter().formatMarkdown(baseResults({ compliant: false, violations: [axeViolation] }));
    assert.match(out, /### 🔴 High（必須修復）/);
    assert.match(out, /\*\*HM1110100C｜WCAG 1\.1\.1 — 圖片缺少替代文字\*\*/);
    assert.match(out, /axe-core `image-alt`/);
    assert.doesNotMatch(out, /### 🟡 Medium/);
  });

  test("驗收慣例獨立分區並標示非 115.05 條文", () => {
    const out = new Formatter().formatMarkdown(
      baseResults({
        violations: [
          { id: "ZH-02", source: "zh", checkCodes: [], wcag: "-", rule: "ZH-02", title: "全形標點", severity: "Low", affectedCount: 1 },
        ],
        conventionChecks: [{ id: "ZH-01", title: "行長與行高", estimatedTime: "15 分鐘" }],
      }),
    );
    assert.match(out, /## 🧭 驗收慣例（非 115\.05 條文）/);
    assert.match(out, /ZH-02 — 全形標點/);
    assert.match(out, /- \[ \] ZH-01：行長與行高/);
    assert.doesNotMatch(out, /## 🔍 自動檢測發現/);
  });

  test("人工稽核只列準則摘要並指向規則檔", () => {
    const out = new Formatter().formatMarkdown(baseResults({ manualAudit: buildManualAudit("A") }));
    assert.match(out, /## 🔶 人工稽核項目（115\.05 稽核評量碼）/);
    assert.match(out, /103 個稽核評量碼/);
    assert.match(out, /\| 1\.1\.1 \|/);
    assert.match(out, /tw-accessibility-115\.05\.json/);
    assert.doesNotMatch(out, /圖片需要加上有意義/, "不應倒出評量碼訊息全文");
  });
});

describe("Formatter#formatJSON", () => {
  test("輸出 checkCodes、severity 與 manualAudit", () => {
    const parsed = JSON.parse(
      new Formatter("json").format(
        baseResults({ violations: [axeViolation], manualAudit: buildManualAudit("A") }),
      ),
    );
    assert.equal(parsed.wcagLevel, "AA");
    assert.equal(parsed.axeVersion, "4.14.0");
    assert.deepEqual(parsed.violations[0].checkCodes, ["HM1110100C"]);
    assert.equal(parsed.violations[0].severity, "High");
    assert.equal(parsed.manualAudit.totalAuditCodes, 103);
  });

  test("failedSources 缺省時輸出空陣列", () => {
    const results = baseResults();
    delete results.failedSources;
    assert.deepEqual(JSON.parse(new Formatter("json").formatJSON(results)).failedSources, []);
  });
});

describe("JSON 輸出：受影響節點", () => {
  const manyDetails = Array.from({ length: 25 }, (_, i) => ({
    element: `<img data-i="${i}">${"x".repeat(300)}`,
    target: `img:nth-of-type(${i + 1})`,
    summary: "Fix any of the following: 缺少 alt",
  }));

  test("每筆 violation 帶 nodes（最多 20 筆）與 totalNodes，既有欄位不變", () => {
    const json = JSON.parse(
      new Formatter("json").format(
        baseResults({ violations: [{ ...axeViolation, affectedCount: 25, details: manyDetails }] }),
      ),
    );
    const v = json.violations[0];
    assert.equal(v.rule, "image-alt");
    assert.equal(v.affectedCount, 25);
    assert.equal(v.totalNodes, 25);
    assert.equal(v.unit, "elements");
    assert.equal(v.nodes.length, 20);
    assert.equal(v.nodes[0].target, "img:nth-of-type(1)");
    assert.equal(v.nodes[0].html.length, 200);
    assert.match(v.nodes[0].summary, /缺少 alt/);
  });

  test("自建 CSS 規則節點帶 sheet、selector、value，並有規則數摘要", () => {
    const summary = {
      unit: "rules", total: 2, own: 1, thirdParty: 1, unused: 1, unusedUnknown: 0, zero: 0,
      ownExamples: [{ selector: ".a", value: "12px", unused: false }],
      bySheet: [
        { sheet: "http://x/own.css", origin: "own", count: 1, unused: 0, examples: [] },
        { sheet: "http://x/lib/v.css", origin: "thirdParty", count: 1, unused: 1, examples: [{ selector: ".b", value: "14px", unused: true }] },
      ],
    };
    const v = {
      ...axeViolation, source: "tw", rule: "CS2140401C", unit: "rules", summary, affectedCount: 2,
      details: [{ element: ".a { font-size: 12px }", target: "http://x/own.css", sheet: "http://x/own.css", selector: ".a", value: "12px", origin: "own", unused: false }],
    };
    const results = baseResults({ violations: [v] });
    const json = JSON.parse(new Formatter("json").format(results));
    const node = json.violations[0].nodes[0];
    assert.equal(json.violations[0].unit, "rules");
    assert.equal(json.violations[0].summary.thirdParty, 1);
    assert.deepEqual(
      { sheet: node.sheet, selector: node.selector, value: node.value, origin: node.origin, unused: node.unused },
      { sheet: "http://x/own.css", selector: ".a", value: "12px", origin: "own", unused: false },
    );
    const md = new Formatter("markdown").format(results);
    assert.match(md, /2 條規則/);
    assert.doesNotMatch(md, /影響元素：2/);
    assert.match(md, /自有 1 條規則、第三方 1 條規則；未被目前頁面任何元素使用 1 條規則/);
    assert.match(md, /`http:\/\/x\/lib\/v\.css`：1 條規則/);
  });
});
