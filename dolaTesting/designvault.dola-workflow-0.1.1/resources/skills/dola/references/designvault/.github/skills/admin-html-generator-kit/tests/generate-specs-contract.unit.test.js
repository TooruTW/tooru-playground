/**
 * generate-specs-contract.unit.test.js
 *
 * CLI-contract tests for scripts/generate-specs.js.
 *
 * SAFETY MAPPING (read the script in full before writing anything here):
 *   - `--check` and no arguments are the only two invocations the script
 *     recognizes. `--check` only calls readFile on the two generated
 *     Markdown files and compares; it never calls writeFile. This branch is
 *     read-only and is what `npm run check-admin-html-specs` runs. No
 *     arguments takes the write branch, which unconditionally `writeFile`s
 *     both `generated/admin-html-generation-spec.md` and
 *     `generated/sa-one-click-prompt.md` — this is what
 *     `npm run generate-admin-html-specs` runs.
 *   - Any other argument (an unrecognized flag like "--bogus", or a typo
 *     such as "--chek") is rejected before either readFile or writeFile is
 *     reached: the script prints the unrecognized argument plus usage to
 *     stderr and exits non-zero. `--help` prints usage and exits 0. Neither
 *     path touches the filesystem.
 *   - Both output paths are computed from the SCRIPT's own file location
 *     (`fileURLToPath(import.meta.url)` -> `kitDirectory` -> `generated/`),
 *     not from `process.cwd()`. So the only way to keep a write-branch
 *     invocation out of the real repo is to run a *copy* of the script that
 *     physically lives outside the repo tree (which is what the tests below
 *     do for every write-branch invocation) — passing a different `cwd` to
 *     spawnSync would NOT have been sufficient by itself.
 *
 * Consequence for this test file: every invocation against the REAL repo
 * script below passes "--check" and only "--check", or an unrecognized/
 * "--help" argument that is rejected before any file access. Every
 * invocation that exercises the write branch (no arguments) runs against a
 * throwaway copy of the script materialized under an OS temp directory via
 * makeTempTree/withTempTree, mirroring the real
 * `scripts/generate-specs.js` + `design.md` + `generated/` layout so the
 * script's own path resolution lands entirely inside the temp tree.
 *
 * Every spawnSync call below has an explicit timeout per the task's hard
 * rule.
 */

import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { makeTempTree } from "../../../../e2e/test-helpers/temp-tree.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const kitDir = path.resolve(__dirname, "..");
const realScriptPath = path.join(kitDir, "scripts", "generate-specs.js");
const realScriptSource = fs.readFileSync(realScriptPath, "utf8");
const realDesignSource = fs.readFileSync(path.join(kitDir, "design.md"), "utf8");

const SPAWN_TIMEOUT_MS = 10_000;

function runReal(args, cwd = kitDir) {
  return spawnSync(process.execPath, [realScriptPath, ...args], {
    cwd,
    encoding: "utf8",
    timeout: SPAWN_TIMEOUT_MS,
  });
}

/**
 * Builds a throwaway copy of the kit's script + design.md + generated/ dir.
 * Uses makeTempTree (not withTempTree): the harness must outlive this call
 * so the caller can spawnSync against it and inspect the generated files
 * afterwards. Callers are responsible for invoking harness.cleanup().
 */
function makeScriptHarness(generatedSeed) {
  const { root, cleanup } = makeTempTree({
    scripts: { "generate-specs.js": realScriptSource },
    "design.md": realDesignSource,
    generated: generatedSeed,
  });
  return {
    root,
    cleanup,
    scriptPath: path.join(root, "scripts", "generate-specs.js"),
    specPath: path.join(root, "generated", "admin-html-generation-spec.md"),
    oneClickPath: path.join(root, "generated", "sa-one-click-prompt.md"),
  };
}

describe("generate-specs.js --check against the real repo tree (read-only)", () => {
  test("exits 0 and reports up to date on the current tree", () => {
    const result = runReal(["--check"]);
    assert.equal(result.status, 0);
    assert.match(result.stdout, /up to date/i);
    assert.equal(result.stderr, "");
  });

  test("--check is idempotent: two consecutive runs agree", () => {
    const first = runReal(["--check"]);
    const second = runReal(["--check"]);
    assert.equal(first.status, 0);
    assert.equal(second.status, 0);
    assert.equal(first.stdout, second.stdout);
  });

  test("--check does not depend on process.cwd()", () => {
    // Path resolution in the script is anchored to import.meta.url, not cwd;
    // running from an unrelated cwd should behave identically.
    const result = runReal(["--check"], os.tmpdir());
    assert.equal(result.status, 0);
    assert.match(result.stdout, /up to date/i);
  });
});

describe("generate-specs.js — argument validation & write mode (temp harness only)", () => {
  test("an unrecognized flag is rejected loudly and writes nothing", () => {
    // Was previously a CONTRACT-DRIFT: `checkOnly` used to be a plain
    // `process.argv.includes("--check")` membership test, so ANY string
    // other than the exact literal "--check" (a typo, an unrelated flag,
    // "--Check") routed into the unguarded write branch and overwrote both
    // generated Markdown files, exit code 0. That mattered because
    // `npm run check-admin-html-specs` is what the pre-commit hook runs to
    // prove nothing is stale — a mistyped flag there would silently
    // regenerate (and could mask real drift) instead of failing. The script
    // now rejects any argument other than "--check"/"--help" before ever
    // calling readFile/writeFile, so this asserts the fixed behavior:
    // non-zero exit, a message naming the bad argument, and untouched files.
    const harness = makeScriptHarness({
      "admin-html-generation-spec.md": "stale placeholder\n",
      "sa-one-click-prompt.md": "stale placeholder\n",
    });
    const result = spawnSync(process.execPath, [harness.scriptPath, "--bogus-flag"], {
      cwd: harness.root,
      encoding: "utf8",
      timeout: SPAWN_TIMEOUT_MS,
    });

    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /Unrecognized argument/i);
    assert.match(result.stderr, /--bogus-flag/);
    assert.match(result.stderr, /Usage/i);

    const specContent = fs.readFileSync(harness.specPath, "utf8");
    const oneClickContent = fs.readFileSync(harness.oneClickPath, "utf8");
    assert.equal(specContent, "stale placeholder\n");
    assert.equal(oneClickContent, "stale placeholder\n");

    harness.cleanup?.();
  });

  test("--help prints usage, exits 0, and writes nothing", () => {
    const harness = makeScriptHarness({
      "admin-html-generation-spec.md": "stale placeholder\n",
      "sa-one-click-prompt.md": "stale placeholder\n",
    });
    const result = spawnSync(process.execPath, [harness.scriptPath, "--help"], {
      cwd: harness.root,
      encoding: "utf8",
      timeout: SPAWN_TIMEOUT_MS,
    });

    assert.equal(result.status, 0);
    assert.match(result.stdout, /Usage/i);

    const specContent = fs.readFileSync(harness.specPath, "utf8");
    assert.equal(specContent, "stale placeholder\n");

    harness.cleanup?.();
  });

  test("no arguments takes the write branch, as `npm run generate-admin-html-specs` relies on", () => {
    const harness = makeScriptHarness({
      "admin-html-generation-spec.md": "stale placeholder\n",
      "sa-one-click-prompt.md": "stale placeholder\n",
    });
    const result = spawnSync(process.execPath, [harness.scriptPath], {
      cwd: harness.root,
      encoding: "utf8",
      timeout: SPAWN_TIMEOUT_MS,
    });

    assert.equal(result.status, 0);
    assert.match(result.stdout, /Generated admin HTML specification/i);

    const specContent = fs.readFileSync(harness.specPath, "utf8");
    const oneClickContent = fs.readFileSync(harness.oneClickPath, "utf8");
    assert.notEqual(specContent, "stale placeholder\n");
    assert.match(specContent, /AUTO-GENERATED from \.\.\/design\.md/);
    assert.match(oneClickContent, /AUTO-GENERATED from \.\.\/design\.md/);

    harness.cleanup?.();
  });
});

describe("generate-specs.js — generation output location & idempotency (temp harness only)", () => {
  test("output lands only under <script-dir>/../generated/, matching the real repo layout", () => {
    const harness = makeScriptHarness({
      "admin-html-generation-spec.md": "",
      "sa-one-click-prompt.md": "",
    });
    // Run from a cwd far away from the harness root, to prove the write
    // targets are resolved from the script's own path, not from cwd.
    const result = spawnSync(process.execPath, [harness.scriptPath], {
      cwd: os.tmpdir(),
      encoding: "utf8",
      timeout: SPAWN_TIMEOUT_MS,
    });

    assert.equal(result.status, 0);
    assert.ok(fs.existsSync(harness.specPath), "expected generated/admin-html-generation-spec.md to exist");
    assert.ok(fs.existsSync(harness.oneClickPath), "expected generated/sa-one-click-prompt.md to exist");

    harness.cleanup?.();
  });

  test("two consecutive generation runs produce byte-identical output (idempotent)", () => {
    const harness = makeScriptHarness({
      "admin-html-generation-spec.md": "",
      "sa-one-click-prompt.md": "",
    });
    const run = () =>
      spawnSync(process.execPath, [harness.scriptPath], {
        cwd: harness.root,
        encoding: "utf8",
        timeout: SPAWN_TIMEOUT_MS,
      });

    const first = run();
    const firstSpec = fs.readFileSync(harness.specPath, "utf8");
    const firstOneClick = fs.readFileSync(harness.oneClickPath, "utf8");

    const second = run();
    const secondSpec = fs.readFileSync(harness.specPath, "utf8");
    const secondOneClick = fs.readFileSync(harness.oneClickPath, "utf8");

    assert.equal(first.status, 0);
    assert.equal(second.status, 0);
    assert.equal(firstSpec, secondSpec);
    assert.equal(firstOneClick, secondOneClick);

    harness.cleanup?.();
  });

  test("after a successful generation run, --check on the same temp harness exits 0", () => {
    const harness = makeScriptHarness({
      "admin-html-generation-spec.md": "",
      "sa-one-click-prompt.md": "",
    });
    const generate = spawnSync(process.execPath, [harness.scriptPath], {
      cwd: harness.root,
      encoding: "utf8",
      timeout: SPAWN_TIMEOUT_MS,
    });
    assert.equal(generate.status, 0);

    const check = spawnSync(process.execPath, [harness.scriptPath, "--check"], {
      cwd: harness.root,
      encoding: "utf8",
      timeout: SPAWN_TIMEOUT_MS,
    });
    assert.equal(check.status, 0);
    assert.match(check.stdout, /up to date/i);

    harness.cleanup?.();
  });

  test("--check reports drift (exit 1) when a generated file is stale, matching the pre-commit gate's contract", () => {
    const harness = makeScriptHarness({
      "admin-html-generation-spec.md": "",
      "sa-one-click-prompt.md": "",
    });
    const generate = spawnSync(process.execPath, [harness.scriptPath], {
      cwd: harness.root,
      encoding: "utf8",
      timeout: SPAWN_TIMEOUT_MS,
    });
    assert.equal(generate.status, 0);

    // Hand-edit one generated file, as README.md warns against ("兩份
    // generated Markdown 由腳本產生，不得人工修改").
    fs.writeFileSync(harness.specPath, "manually edited, now stale\n", "utf8");

    const check = spawnSync(process.execPath, [harness.scriptPath, "--check"], {
      cwd: harness.root,
      encoding: "utf8",
      timeout: SPAWN_TIMEOUT_MS,
    });
    assert.equal(check.status, 1);
    assert.match(check.stderr, /stale/i);
    assert.match(check.stderr, /admin-html-generation-spec\.md/);

    harness.cleanup?.();
  });
});
