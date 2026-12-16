#!/usr/bin/env node

/* CLI：無障礙修復對照報告（init／capture／report／check） */

import { parseArgs } from "node:util";
import fs from "node:fs";
import path from "node:path";
import {
  MODES,
  checkManifest,
  createManifest,
  defaultOutDir,
  gitignoreReminder,
  loadManifest,
  saveManifest,
  todayString,
  validateManifest,
} from "../scan/evidence/manifest.js";
import { captureManifest, PHASES } from "../scan/evidence/capture.js";
import { buildReport, VARIANTS } from "../scan/evidence/report.js";

const COMMANDS = {
  init: {
    usage: "init --out <dir> --mode improvement|reply --project <名> --site <網站名> --scope front|all [--scope-basis <文字>] [--date YYYY-MM-DD] [--force]",
    options: {
      out: { type: "string" },
      mode: { type: "string" },
      project: { type: "string" },
      site: { type: "string" },
      scope: { type: "string" },
      "scope-basis": { type: "string" },
      standard: { type: "string" },
      level: { type: "string" },
      date: { type: "string" },
      force: { type: "boolean" },
    },
    required: ["mode", "project", "scope"],
  },
  capture: {
    usage: "capture --manifest <dir>/evidence.json --phase before|after --base-url <url> [--env-label <名>] [--commit <sha>] [--only 01,03] [--timeout <ms>]",
    options: {
      manifest: { type: "string" },
      phase: { type: "string" },
      "base-url": { type: "string" },
      "env-label": { type: "string" },
      commit: { type: "string" },
      only: { type: "string" },
      timeout: { type: "string" },
    },
    required: ["manifest", "phase", "base-url"],
  },
  report: {
    usage: "report --manifest <dir>/evidence.json [--variants web,a4,full] [--repo <專案路徑> --range <before>..<after>]",
    options: {
      manifest: { type: "string" },
      variants: { type: "string" },
      repo: { type: "string" },
      range: { type: "string" },
    },
    required: ["manifest"],
  },
  check: {
    usage: "check --manifest <dir>/evidence.json",
    options: { manifest: { type: "string" } },
    required: ["manifest"],
  },
};

function printHelp() {
  console.log(
    [
      "Usage: a11y-evidence <command> [options]",
      "",
      "無障礙修復對照報告：修改前後截圖、色彩對比與結構修正對照",
      "",
      "Commands:",
      ...Object.entries(COMMANDS).map(([, c]) => `  ${c.usage}`),
    ].join("\n"),
  );
}

function fail(message, code = 1) {
  console.error(`error: ${message}`);
  process.exit(code);
}

function parse(command, argv) {
  const spec = COMMANDS[command];
  let parsed;
  try {
    parsed = parseArgs({ args: argv, options: { ...spec.options, help: { type: "boolean", short: "h" } }, allowPositionals: false, strict: true });
  } catch (e) {
    fail(e.message);
  }
  if (parsed.values.help) {
    console.log(`Usage: a11y-evidence ${spec.usage}`);
    process.exit(0);
  }
  for (const name of spec.required) if (!parsed.values[name]) fail(`missing required option '--${name}'`);
  return parsed.values;
}

function remind(dir) {
  const msg = gitignoreReminder(dir);
  if (msg) console.warn(`⚠️  ${msg}`);
}

async function cmdInit(v) {
  if (!MODES.includes(v.mode)) fail(`option '--mode' must be one of ${MODES.join(", ")}`);
  const date = v.date || todayString();
  const out = path.resolve(v.out || defaultOutDir(process.cwd(), { project: v.project, scope: v.scope, mode: v.mode, date }));
  const file = path.join(out, "evidence.json");
  if (fs.existsSync(file) && !v.force) fail(`${file} 已存在（加 --force 覆寫）`);
  fs.mkdirSync(path.join(out, "screenshots"), { recursive: true });
  const manifest = createManifest({
    mode: v.mode,
    project: v.project,
    site: v.site,
    scope: v.scope,
    scopeBasis: v["scope-basis"],
    standard: v.standard,
    level: v.level,
    date,
  });
  saveManifest(file, manifest);
  console.log(`✅ 已建立 ${file}`);
  remind(out);
}

async function cmdCapture(v) {
  if (!PHASES.includes(v.phase)) fail(`option '--phase' must be one of ${PHASES.join(", ")}`);
  const { failures } = await captureManifest({
    manifestPath: path.resolve(v.manifest),
    phase: v.phase,
    baseUrl: v["base-url"],
    envLabel: v["env-label"],
    commit: v.commit,
    only: v.only ? v.only.split(",").map((s) => s.trim()).filter(Boolean) : null,
    timeout: v.timeout ? Number(v.timeout) : undefined,
  });
  remind(path.dirname(path.resolve(v.manifest)));
  if (failures.length) fail(`${failures.length} 項擷取失敗：${failures.map((f) => f.id).join(", ")}`);
}

async function cmdReport(v) {
  const variants = v.variants ? v.variants.split(",").map((s) => s.trim()).filter(Boolean) : VARIANTS;
  const { files } = await buildReport({ manifestPath: path.resolve(v.manifest), variants, repo: v.repo, range: v.range });
  files.forEach((f) => console.log(`✅ ${f}`));
  remind(path.dirname(path.resolve(v.manifest)));
}

async function cmdCheck(v) {
  const file = path.resolve(v.manifest);
  const manifest = loadManifest(file);
  const { errors, warnings } = validateManifest(manifest);
  warnings.forEach((w) => console.warn(`⚠️  ${w}`));
  if (errors.length) fail(`evidence.json 驗證失敗：\n- ${errors.join("\n- ")}`);
  const missing = checkManifest(manifest, path.dirname(file));
  saveManifest(file, manifest);
  if (missing.length) {
    console.error(`❌ ${missing.length} 項 visual 缺修改後截圖（已標為 unknown）：`);
    missing.forEach((i) => console.error(`  - ${i.id} ${i.title}`));
    process.exit(2);
  }
  console.log("✅ 所有 visual 項目都有修改後截圖");
}

const [command, ...rest] = process.argv.slice(2);
if (!command || command === "-h" || command === "--help") {
  printHelp();
  process.exit(command ? 0 : 1);
}
if (!(command in COMMANDS)) fail(`unknown command '${command}'`);

const handlers = { init: cmdInit, capture: cmdCapture, report: cmdReport, check: cmdCheck };
handlers[command](parse(command, rest)).catch((e) => fail(e.message));
