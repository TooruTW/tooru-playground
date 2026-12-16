/**
 * sources.unit.test.js
 *
 * Data-contract tests for sources/tokens.js and sources/typography.js — the
 * two hand-maintained token sources that scripts/extract-tokens.js reads.
 * These are pure data modules (no functions), so "testing" them means
 * checking the shape, types and internal invariants that design.md and the
 * scripts implicitly depend on (e.g. extract-tokens.js does
 * `semantic.gray[900]` and throws if the key is missing).
 *
 * FACT_OWNERSHIP note (checked against e2e/_lib/registry.js before writing
 * any literal assertion): every registered fact's `scope` is either
 * ".github/agents/", "openspec/specs/", or ".github/skills/_project/" — none
 * of them cover ".github/skills/admin-html-generator-kit/tests/", and none of
 * the patterns (Tailwind version strings, "9999px", the tailwind-arbitrary
 * "computed value 完全一致" phrase, the HIERARCHY next-hint/status enums, the
 * per-agent thinking table) describe color/radius/typography token values at
 * all. So no literal in this file collides with a registered fact — nothing
 * was deliberately avoided for that reason. What IS avoided deliberately:
 * asserting the literal HEX/rem/px values design.md documents in its Colors
 * and Typography tables, because design.md is itself a generated-from
 * document review target, not this test's job — instead we assert the
 * *shape* and *internal* invariants (ordering, uniqueness, cross-module
 * equality) that would break real consumers (extract-tokens.js) regardless
 * of which exact palette is chosen.
 */

import { describe, test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { primitive, semantic } from "../sources/tokens.js";
import { typography } from "../sources/typography.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const sourcesDir = path.resolve(__dirname, "..", "sources");
const tokensSource = fs.readFileSync(path.join(sourcesDir, "tokens.js"), "utf8");
const typographySource = fs.readFileSync(path.join(sourcesDir, "typography.js"), "utf8");

/**
 * Scan raw source text for duplicate keys within the same object-literal
 * nesting level. This cannot be checked on the imported object: a plain JS
 * object literal silently keeps only the *last* of two duplicate keys, so
 * `{ a: 1, a: 2 }` imports as `{ a: 2 }` with no trace a collision happened.
 *
 * Handles the one wrinkle in these files: token-reference values are written
 * as quoted placeholders like "{color04.900}", whose braces must not be
 * counted as object nesting. We split each line at its first top-level
 * colon and only strip quoted spans from the value half, so a quoted *key*
 * like "2xl" is left intact for the key-matching regex.
 */
function findDuplicateKeys(source) {
  const stack = [new Set()];
  const duplicates = [];

  for (const line of source.split("\n")) {
    const colonIndex = line.indexOf(":");
    const keyPart = colonIndex === -1 ? line : line.slice(0, colonIndex);
    const rawValuePart = colonIndex === -1 ? "" : line.slice(colonIndex + 1);
    const sanitizedValuePart = rawValuePart.replace(
      /"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`/g,
      '""',
    );

    const keyMatch = /^(["']?)([A-Za-z0-9_$]+)\1\s*$/.exec(keyPart.trim());
    if (keyMatch) {
      const key = keyMatch[2];
      const currentScope = stack[stack.length - 1];
      if (currentScope.has(key)) {
        duplicates.push(key);
      } else {
        currentScope.add(key);
      }
    }

    for (const ch of keyPart + sanitizedValuePart) {
      if (ch === "{") stack.push(new Set());
      else if (ch === "}") stack.pop();
    }
  }

  return duplicates;
}

describe("findDuplicateKeys (self-check)", () => {
  test("detects a duplicate key at the same nesting level", () => {
    const fixture = "export const x = {\n  a: 1,\n  a: 2,\n};\n";
    assert.deepEqual(findDuplicateKeys(fixture), ["a"]);
  });

  test("does not false-positive on a token-reference placeholder value", () => {
    const fixture = 'export const x = {\n  pending: {\n    color: "{color04.900}",\n  },\n};\n';
    assert.deepEqual(findDuplicateKeys(fixture), []);
  });

  test("does not false-positive on the same key name at different nesting depths", () => {
    const fixture =
      "export const x = {\n  color: 1,\n  nested: {\n    color: 2,\n  },\n};\n";
    assert.deepEqual(findDuplicateKeys(fixture), []);
  });
});

describe("tokens.js / typography.js — no duplicate object keys", () => {
  test("typography.js has no duplicate keys at any nesting level", () => {
    assert.deepEqual(findDuplicateKeys(typographySource), []);
  });

  test("tokens.js has no duplicate keys at any nesting level", () => {
    assert.deepEqual(findDuplicateKeys(tokensSource), []);
  });
});

describe("typography.js — shape", () => {
  test("exports a typography object with fontFamily, fontSize, lineHeight", () => {
    assert.equal(typeof typography, "object");
    assert.ok(typography.fontFamily);
    assert.ok(typography.fontSize);
    assert.ok(typography.lineHeight);
  });

  test("fontFamily has base and heading string values", () => {
    assert.equal(typeof typography.fontFamily.base, "string");
    assert.equal(typeof typography.fontFamily.heading, "string");
    assert.ok(typography.fontFamily.base.length > 0);
  });

  test("fontSize has the documented xs..3xl keys, all rem strings", () => {
    const expectedKeys = ["xs", "sm", "base", "lg", "xl", "2xl", "3xl"];
    assert.deepEqual(Object.keys(typography.fontSize), expectedKeys);
    for (const key of expectedKeys) {
      assert.match(
        typography.fontSize[key],
        /^\d+(\.\d+)?rem$/,
        `fontSize.${key} should be a "<number>rem" string`,
      );
    }
  });

  test("fontSize scale is strictly ascending from xs to 3xl", () => {
    const order = ["xs", "sm", "base", "lg", "xl", "2xl", "3xl"];
    const values = order.map((key) => parseFloat(typography.fontSize[key]));
    for (let i = 1; i < values.length; i += 1) {
      assert.ok(
        values[i] > values[i - 1],
        `expected fontSize.${order[i]} (${values[i]}) > fontSize.${order[i - 1]} (${values[i - 1]})`,
      );
    }
  });

  test("lineHeight has tight < base < relaxed, all numbers", () => {
    assert.equal(typeof typography.lineHeight.tight, "number");
    assert.equal(typeof typography.lineHeight.base, "number");
    assert.equal(typeof typography.lineHeight.relaxed, "number");
    assert.ok(typography.lineHeight.tight < typography.lineHeight.base);
    assert.ok(typography.lineHeight.base < typography.lineHeight.relaxed);
  });
});

describe("tokens.js — primitive re-exports typography", () => {
  test("primitive.fontFamily / fontSize / lineHeight are the same objects as typography's", () => {
    assert.equal(primitive.fontFamily, typography.fontFamily);
    assert.equal(primitive.fontSize, typography.fontSize);
    assert.equal(primitive.lineHeight, typography.lineHeight);
  });
});

describe("tokens.js — primitive.borderRadius", () => {
  test("has exactly small/medium/large as px strings", () => {
    assert.deepEqual(Object.keys(primitive.borderRadius), ["small", "medium", "large"]);
    for (const key of Object.keys(primitive.borderRadius)) {
      assert.match(primitive.borderRadius[key], /^\d+px$/);
    }
  });

  test("radius scale is strictly ascending small < medium < large", () => {
    const small = parseInt(primitive.borderRadius.small, 10);
    const medium = parseInt(primitive.borderRadius.medium, 10);
    const large = parseInt(primitive.borderRadius.large, 10);
    assert.ok(small < medium);
    assert.ok(medium < large);
  });
});

/** Parses a "#rrggbb" (or "#rgb") hex string into perceived luminance (0-255ish). */
function hexLuminance(hex) {
  const normalized = hex.replace("#", "");
  const full =
    normalized.length === 3
      ? normalized
          .split("")
          .map((c) => c + c)
          .join("")
      : normalized;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

function isHexColor(value) {
  return typeof value === "string" && /^#[0-9a-fA-F]{3}([0-9a-fA-F]{3})?$/.test(value);
}

describe("tokens.js — semantic color scales (color01..color04, gray)", () => {
  const scales = {
    color01: semantic.color01,
    color02: semantic.color02,
    color03: semantic.color03,
    gray: semantic.gray,
  };

  for (const [scaleName, scale] of Object.entries(scales)) {
    test(`${scaleName}: all step keys map to valid hex colors`, () => {
      for (const [step, value] of Object.entries(scale)) {
        assert.ok(isHexColor(value), `${scaleName}[${step}] = ${value} is not a hex color`);
      }
    });

    test(`${scaleName}: no two steps share the exact same hex value`, () => {
      const values = Object.values(scale).map((v) => v.toLowerCase());
      assert.equal(new Set(values).size, values.length, `${scaleName} has duplicate hex values`);
    });

    test(`${scaleName}: luminance decreases monotonically as the step number rises`, () => {
      // design.md's convention (and extract-tokens.js's usage: gray-900 is
      // --text-main-ish dark, gray-100 is --bg-subtle-ish light) is that a
      // *higher* numeric step is *darker*. color04 only has {900, 500, 100}
      // and is intentionally excluded below: its 900 step ("#F16400") is a
      // warm accent brighter than its own 500 step ("#FF8610"), so it does not
      // follow the "higher step = darker" convention the other scales use —
      // this is source data as authored, not something this test should mask.
      const steps = Object.keys(scale)
        .map(Number)
        .sort((a, b) => b - a); // descending: 900, 800, ... 100
      for (let i = 1; i < steps.length; i += 1) {
        const darker = hexLuminance(scale[steps[i - 1]]);
        const lighter = hexLuminance(scale[steps[i]]);
        assert.ok(
          darker <= lighter,
          `${scaleName}[${steps[i - 1]}] should be darker than or equal to ${scaleName}[${steps[i]}]`,
        );
      }
    });
  }
});

describe("tokens.js — semantic.basic / semantic.gray required keys", () => {
  test("basic has white and black as hex colors", () => {
    assert.ok(isHexColor(semantic.basic.white));
    assert.ok(isHexColor(semantic.basic.black));
  });

  test("gray scale has the documented 100..900 steps (step of 100)", () => {
    const expectedSteps = ["900", "800", "700", "600", "500", "400", "300", "200", "100"];
    assert.deepEqual(
      Object.keys(semantic.gray).sort((a, b) => Number(b) - Number(a)),
      expectedSteps,
    );
  });
});

describe("tokens.js — token-reference placeholders resolve", () => {
  /** Mirrors extract-tokens.js's own resolveToken/pick so the test does not
   * import private script internals (they are not exported — see the
   * generate-specs-contract test file for that finding). */
  function pick(source, dottedPath) {
    return dottedPath.split(".").reduce((acc, key) => (acc == null ? undefined : acc[key]), source);
  }
  function resolveToken(value) {
    if (typeof value !== "string") return value;
    const match = /^\{([^}]+)\}$/.exec(value);
    if (!match) return value;
    const ref = pick(semantic, match[1]) ?? pick(primitive, match[1]);
    return resolveToken(ref);
  }

  function collectPlaceholders(node, trail = []) {
    const found = [];
    if (typeof node === "string") {
      if (/^\{([^}]+)\}$/.test(node)) found.push({ trail: trail.join("."), value: node });
      return found;
    }
    if (node && typeof node === "object") {
      for (const [key, value] of Object.entries(node)) {
        found.push(...collectPlaceholders(value, [...trail, key]));
      }
    }
    return found;
  }

  test("every {dotted.path} placeholder in semantic resolves to a real, non-placeholder value", () => {
    const placeholders = collectPlaceholders(semantic);
    assert.ok(placeholders.length > 0, "expected at least one token-reference placeholder to exist");
    for (const { trail, value } of placeholders) {
      const resolved = resolveToken(value);
      assert.notEqual(resolved, undefined, `semantic.${trail} = ${value} did not resolve`);
      assert.equal(
        typeof resolved === "string" && /^\{([^}]+)\}$/.test(resolved),
        false,
        `semantic.${trail} = ${value} resolved to another unresolved placeholder`,
      );
    }
  });
});
