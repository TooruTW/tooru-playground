/* axe runOnly 等級 tag 與額外規則 */

import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { axeTagsForLevel, buildAxeRunOptions, AXE_VERSION } from "../scan/scanner.js";

describe("axeTagsForLevel", () => {
  test("使用本機 axe-core 4.14", () => {
    assert.match(AXE_VERSION, /^4\.14\./);
  });

  test("A 只含 A 級 tag", () => {
    const tags = axeTagsForLevel("A");
    assert.ok(tags.includes("wcag2a"));
    assert.ok(tags.includes("wcag21a"));
    assert.ok(!tags.some((t) => t.endsWith("aa")));
  });

  test("AA 含 A 與 AA，不含 AAA", () => {
    const tags = axeTagsForLevel("AA");
    for (const t of ["wcag2a", "wcag21a", "wcag2aa", "wcag21aa", "wcag22aa"]) {
      assert.ok(tags.includes(t), t);
    }
    assert.ok(!tags.some((t) => t.endsWith("aaa")));
  });

  test("AAA 再加上 wcag2aaa，且不含 axe 沒有的 tag", () => {
    const tags = axeTagsForLevel("AAA");
    assert.ok(tags.includes("wcag2aaa"));
    assert.ok(!tags.includes("wcag2a-obsolete"));
  });

  test("不支援的等級拋錯", () => {
    assert.throws(() => axeTagsForLevel("B"), /不支援的 WCAG 等級/);
  });
});

describe("buildAxeRunOptions", () => {
  test("runOnly 以 tag 篩選，額外規則以 rules.enabled 啟用", () => {
    const opts = buildAxeRunOptions("A", ["heading-order"]);
    assert.equal(opts.runOnly.type, "tag");
    assert.deepEqual(opts.runOnly.values, axeTagsForLevel("A"));
    assert.deepEqual(opts.rules, { "heading-order": { enabled: true } });
  });
});
