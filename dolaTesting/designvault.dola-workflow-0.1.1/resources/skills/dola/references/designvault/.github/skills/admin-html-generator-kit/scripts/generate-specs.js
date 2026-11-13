import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const kitDirectory = path.resolve(scriptDirectory, "..");
const generatedDirectory = path.join(kitDirectory, "generated");
const designPath = path.join(kitDirectory, "design.md");
const specificationPath = path.join(generatedDirectory, "admin-html-generation-spec.md");
const oneClickPath = path.join(generatedDirectory, "sa-one-click-prompt.md");
const args = process.argv.slice(2);
const usage =
  "Usage: node generate-specs.js [--check]\n  (no args)  write the generated Markdown files from design.md\n  --check    verify the generated Markdown files are not stale (used by the pre-commit gate); never writes";

if (args.includes("--help")) {
  console.log(usage);
  process.exit(0);
}

// Anything other than the exact "--check" flag used to fall through to the
// unguarded write branch below (e.g. a typo like "--chek"). Since
// `npm run check-admin-html-specs` runs this file to prove `generated/` is
// not stale, that silent fallthrough could mask real drift instead of
// failing loudly, so reject unrecognized arguments before touching any file.
const unrecognized = args.filter((arg) => arg !== "--check");
if (unrecognized.length > 0) {
  console.error(`Unrecognized argument: ${unrecognized.join(", ")}`);
  console.error(usage);
  process.exit(1);
}

const checkOnly = args.includes("--check");

const normalize = (content) => `${content.replace(/\r\n/g, "\n").trim()}\n`;
const design = normalize(await readFile(designPath, "utf8"));

const specification = normalize(`<!-- AUTO-GENERATED from ../design.md by scripts/generate-specs.js. DO NOT EDIT. -->

# 後台 HTML 畫面生成規格

本檔是給 AI 與進階使用者的完整規格，由 \`design.md\` 自動產生。規則異動請只修改 \`design.md\`，再執行 \`npm run generate-admin-html-specs\`。

---

${design}`);

const oneClickPrompt = normalize(`<!-- AUTO-GENERATED from ../design.md by scripts/generate-specs.js. DO NOT EDIT. -->

# SA 一鍵複製給 AI

請依照下方完整契約與「SA 畫面需求」，建立可直接下載與開啟的後台 HTML 專案。

## 固定指令

1. 請建立 \`output/demo/YYYY-MM-DD/\` 專案結構，提供完整檔案下載或逐檔完整內容。
2. HTML、CSS、JavaScript 必須分離，HTML 使用相對路徑引用資產，不需安裝套件或執行 build。
3. 請自行從自然語言判斷 pageType，並完整套用下方契約；不得另創後台殼層或視覺系統。
4. 若附有截圖，只讀取內容、欄位、流程與資訊架構，不得沿用截圖樣式。
5. 若模型不支援檔案產出，請明確說明，並逐檔輸出 HTML、CSS、JavaScript 與必要資源的完整內容。

---

${specification}

---

## SA 畫面需求

請在此貼上頁面需求、欄位、操作、流程、狀態與必要截圖說明。
`);

const outputs = [
  [specificationPath, specification],
  [oneClickPath, oneClickPrompt],
];

if (checkOnly) {
  const staleFiles = [];

  for (const [filePath, expected] of outputs) {
    const actual = normalize(await readFile(filePath, "utf8"));
    if (actual !== expected) {
      staleFiles.push(path.relative(process.cwd(), filePath));
    }
  }

  if (staleFiles.length > 0) {
    console.error("Generated admin HTML specifications are stale:");
    staleFiles.forEach((filePath) => console.error(`- ${filePath}`));
    console.error("Run: npm run generate-admin-html-specs");
    process.exitCode = 1;
  } else {
    console.log("Admin HTML generated specifications are up to date.");
  }
} else {
  await Promise.all(outputs.map(([filePath, content]) => writeFile(filePath, content, "utf8")));
  console.log("Generated admin HTML specification and SA one-click prompt from design.md.");
}
