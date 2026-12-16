#!/usr/bin/env node

/**
 * CLI: a11y-website-audit 命令列介面
 *
 * 改用 node:util.parseArgs（Node 20+ 內建）取代 commander，移除外部依賴：
 * 根目錄 package.json 沒有安裝步驟、CI（azure-pipelines.yml）刻意不跑
 * `npm install`，commander 只宣告在本 skill 自己的 package.json，導致乾淨
 * clone 下 `npm test` 必因缺依賴失敗。詳見
 * memory/cold/gaps/skill-caller-coverage.md 缺口 5。
 *
 * parseArgs 本身不支援 commander 的 choices()／必要參數／未知旗標偵測，
 * 這裡手動實作，訊息格式對齊原本 commander 的輸出，讓
 * tests/cli-contract.unit.test.js 既有斷言不需改動。
 */

import { parseArgs } from "node:util";
import runScan from "../scan/index.js";
import fs from "fs";
import path from "path";

const pkg = JSON.parse(
  fs.readFileSync(new URL("../package.json", import.meta.url)),
);

// 選項定義：type 供 parseArgs 解析用；choices/default/help 供驗證與 --help 顯示用。
const OPTION_SPECS = {
  standard: {
    type: "string",
    metavar: "<standard>",
    default: "tw",
    help: "rule sources (tw|wcag|zh|all)  tw=網站無障礙規範 115.05（axe＋自建檢測碼＋驗收慣例） wcag=僅 axe WCAG 規則 zh=僅驗收慣例 all=tw 的別名",
  },
  level: {
    type: "string",
    metavar: "<level>",
    default: "AA",
    choices: ["A", "AA", "AAA"],
    help: "WCAG / 115.05 level (A|AA|AAA); AA includes A",
  },
  format: {
    type: "string",
    metavar: "<format>",
    default: "markdown",
    choices: ["markdown", "json"],
    help: "output format (markdown|json)",
  },
  output: {
    type: "string",
    metavar: "<path>",
    help: "output file path (optional)",
  },
  "wcag-only": {
    type: "boolean",
    help: "[deprecated] alias for --standard wcag",
  },
  "skip-images": {
    type: "boolean",
    help: "skip image loading for faster scan",
  },
  "wait-for-selector": {
    type: "string",
    metavar: "<selector>",
    help: "wait for selector before scanning",
  },
  "ignore-https-errors": {
    type: "boolean",
    help: "ignore HTTPS certificate errors (trusted dev environments only, e.g. self-signed localhost)",
  },
  checkpoint: {
    type: "boolean",
    help: "save report to openspec/checkpoints/",
  },
  operator: {
    type: "string",
    metavar: "<name>",
    help: "operator name for checkpoint (default: anonymous)",
  },
  version: {
    type: "boolean",
    short: "V",
    help: "output the version number",
  },
  help: {
    type: "boolean",
    short: "h",
    help: "display help for command",
  },
};

function buildParseOptions() {
  const options = {};
  for (const [name, spec] of Object.entries(OPTION_SPECS)) {
    options[name] = { type: spec.type };
    if (spec.short) options[name].short = spec.short;
  }
  return options;
}

function fail(message) {
  console.error(`error: ${message}`);
  process.exit(1);
}

function printHelp() {
  const lines = [
    "Usage: a11y-website-audit [options] <url>",
    "",
    pkg.description,
    "",
    "Arguments:",
    "  url                             target website URL",
    "",
    "Options:",
    "  -V, --version                   output the version number",
    `  --standard <standard>           ${OPTION_SPECS.standard.help} (default: "tw")`,
    `  --level <level>                 ${OPTION_SPECS.level.help} (choices: "A", "AA", "AAA", default: "AA")`,
    `  --format <format>                ${OPTION_SPECS.format.help} (choices: "markdown", "json", default: "markdown")`,
    `  --output <path>                 ${OPTION_SPECS.output.help}`,
    `  --wcag-only                      ${OPTION_SPECS["wcag-only"].help}`,
    `  --skip-images                    ${OPTION_SPECS["skip-images"].help}`,
    `  --wait-for-selector <selector>   ${OPTION_SPECS["wait-for-selector"].help}`,
    `  --ignore-https-errors            ${OPTION_SPECS["ignore-https-errors"].help}`,
    `  --checkpoint                     ${OPTION_SPECS.checkpoint.help}`,
    `  --operator <name>                ${OPTION_SPECS.operator.help}`,
    "  -h, --help                       display help for command",
  ];
  console.log(lines.join("\n"));
}

let parsed;
try {
  parsed = parseArgs({
    args: process.argv.slice(2),
    options: buildParseOptions(),
    allowPositionals: true,
    strict: false,
    tokens: true,
  });
} catch (err) {
  fail(err.message);
}

// strict:false 下 parseArgs 不會拋出未知旗標錯誤，需自行比對已宣告的選項。
for (const token of parsed.tokens) {
  if (token.kind === "option" && !(token.name in OPTION_SPECS)) {
    fail(`unknown option '${token.rawName}'`);
  }
}

const values = {};
for (const [name, spec] of Object.entries(OPTION_SPECS)) {
  values[name] =
    name in parsed.values ? parsed.values[name] : spec.default;
}

// --help / --version 比照 commander：即使缺少必要參數 <url> 也優先處理。
if (values.help) {
  printHelp();
  process.exit(0);
}
if (values.version) {
  console.log(pkg.version);
  process.exit(0);
}

if (parsed.positionals.length === 0) {
  fail("missing required argument 'url'");
}
const url = parsed.positionals[0];

for (const name of ["level", "format"]) {
  const spec = OPTION_SPECS[name];
  if (!spec.choices.includes(values[name])) {
    fail(
      `option '--${name} ${spec.metavar}' argument '${values[name]}' is invalid. Allowed choices are ${spec.choices.join(", ")}.`,
    );
  }
}

const options = values;

(async () => {
  try {
    console.log("🔍 a11y-website-audit v" + pkg.version);
    console.log("");

    // --wcag-only 曾長期完全失效（傳出的欄位名管線從不讀取）。保留為別名讓
    // 既有腳本不致中斷，但明確警告並導向 --standard。
    let standard = options.standard;
    if (options["wcag-only"]) {
      console.warn(
        "⚠️  --wcag-only 已過時，請改用 --standard wcag。本次以 --standard wcag 執行。",
      );
      standard = "wcag";
    }

    const result = await runScan({
      url,
      standard,
      wcagLevel: options.level,
      format: options.format,
      skipImages: options["skip-images"],
      waitForSelector: options["wait-for-selector"],
      ignoreHttpsErrors: options["ignore-https-errors"] === true,
    });

    if (!result.success) {
      console.error("❌ 掃描失敗:", result.error);
      process.exit(1);
    }

    // 輸出報告
    if (options.output) {
      fs.writeFileSync(options.output, result.report);
      console.log(`✅ 報告已儲存至：${options.output}`);
    } else {
      console.log(result.report);
    }

    // 可選：存放到 checkpoint
    if (options.checkpoint) {
      const checkpointDir = "openspec/checkpoints";
      const operator = options.operator || "anonymous";
      const urlDomain = new URL(url).hostname.replace(/\./g, "-");
      const timestamp = new Date()
        .toISOString()
        .replace(/[-:]/g, "")
        .slice(0, 15);
      const filename = `${timestamp}_${urlDomain}_a11y-website-audit_by-${operator}.md`;
      const checkpointPath = path.join(checkpointDir, filename);

      fs.mkdirSync(checkpointDir, { recursive: true });
      fs.writeFileSync(checkpointPath, result.report);
      console.log(`📁 Checkpoint 已儲存至：${checkpointPath}`);
    }
  } catch (error) {
    console.error("❌ 錯誤:", error.message);
    process.exit(1);
  }
})();
