/* 115.05 規則檔、C 碼對應表與人工稽核清單 */

import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import {
  loadTwSpec,
  loadCheckCodeMap,
  checkCodesForAxeRule,
  axeRulesForLevel,
  unmappedCheckCodes,
  buildManualAudit,
  levelIncludes,
} from "../scan/tw-spec.js";

const require = createRequire(import.meta.url);
const axe = require("axe-core");

describe("115.05 規則檔", () => {
  test("由 a11y/scan/references 載入，數量與官方一致", () => {
    const spec = loadTwSpec();
    assert.equal(spec.version, "115.05");
    assert.equal(spec.successCriteria.length, 87);
    assert.equal(spec.checkCodes.length, 28);
    assert.equal(spec.auditCodes.length, 216);
    assert.ok(spec.successCriteria.find((s) => s.id === "4.1.1").removed);
  });
});

describe("C 碼 ↔ axe 對應表", () => {
  const spec = loadTwSpec();
  const map = loadCheckCodeMap();
  const specCodes = new Set(spec.checkCodes.map((c) => c.code));
  const listed = [...Object.keys(map.axe), ...map.custom, ...map.unmapped];

  test("每個 C 碼都存在於規則檔", () => {
    for (const code of listed) assert.ok(specCodes.has(code), `${code} 不在規則檔`);
  });

  test("28 個 C 碼都有歸類，unmapped 不與 axe／custom 重疊", () => {
    assert.deepEqual([...new Set(listed)].sort(), [...specCodes].sort());
    const automated = new Set([...Object.keys(map.axe), ...map.custom]);
    for (const code of map.unmapped) assert.ok(!automated.has(code), `${code} 同時列為 unmapped`);
    for (const list of [Object.keys(map.axe), map.custom, map.unmapped]) {
      assert.equal(list.length, new Set(list).size, "同一清單內有重複");
    }
  });

  test("每個 axe 規則 id 都存在於 axe-core 4.14", () => {
    assert.match(axe.version, /^4\.14\./);
    const ids = new Set(axe.getRules().map((r) => r.ruleId));
    for (const [code, rules] of Object.entries(map.axe)) {
      assert.ok(rules.length > 0, `${code} 沒有對應規則`);
      for (const id of rules) assert.ok(ids.has(id), `${code} → ${id} 不存在於 axe-core`);
    }
  });
});

describe("等級篩選", () => {
  test("levelIncludes：AA 含 A、不含 AAA", () => {
    assert.equal(levelIncludes("AA", "A"), true);
    assert.equal(levelIncludes("AA", "AA"), true);
    assert.equal(levelIncludes("AA", "AAA"), false);
    assert.equal(levelIncludes("A", "AA"), false);
  });

  test("checkCodesForAxeRule 依等級回傳 C 碼", () => {
    assert.deepEqual(checkCodesForAxeRule("image-alt", "A"), ["HM1110100C"]);
    assert.deepEqual(checkCodesForAxeRule("valid-lang", "A"), []);
    assert.deepEqual(checkCodesForAxeRule("valid-lang", "AA"), ["HM2310200C"]);
    assert.deepEqual(checkCodesForAxeRule("color-contrast", "AA"), []);
  });

  test("axeRulesForLevel 含 best-practice 的 heading-order，A 級不含 valid-lang", () => {
    assert.ok(axeRulesForLevel("A").includes("heading-order"));
    assert.ok(!axeRulesForLevel("A").includes("valid-lang"));
    assert.ok(axeRulesForLevel("AA").includes("valid-lang"));
  });

  test("unmappedCheckCodes 依等級回傳", () => {
    assert.deepEqual(
      unmappedCheckCodes("A").map((c) => c.code).sort(),
      ["HM1110103C", "HM1130200C", "HM1240102C"],
    );
    assert.equal(unmappedCheckCodes("AAA").length, 5);
  });
});

describe("buildManualAudit", () => {
  test("不含已刪除的 4.1.1，評量碼數符合各等級總數", () => {
    const a = buildManualAudit("A");
    const aa = buildManualAudit("AA");
    const aaa = buildManualAudit("AAA");
    assert.ok(!aa.criteria.some((c) => c.sc === "4.1.1"));
    assert.equal(a.totalAuditCodes, 103);
    assert.equal(aa.totalAuditCodes, 103 + 58);
    assert.equal(aaa.totalAuditCodes, 216);
  });

  test("頁面沒有影音與表單時略過相關準則", () => {
    const full = buildManualAudit("AA");
    const gated = buildManualAudit("AA", { nonText: true, media: false, form: false });
    assert.ok(gated.totalCriteria < full.totalCriteria);
    assert.ok(gated.skipped.some((s) => s.sc === "1.2.1"));
    assert.ok(gated.skipped.some((s) => s.sc === "3.3.1"));
    assert.ok(!gated.criteria.some((c) => c.sc.startsWith("1.2.")));
    assert.ok(gated.criteria.some((c) => c.sc === "1.1.1"));
  });
});
