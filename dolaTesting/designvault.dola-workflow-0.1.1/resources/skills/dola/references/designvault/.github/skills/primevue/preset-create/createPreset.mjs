#!/usr/bin/env node
import { mkdir, writeFile, access } from "fs/promises";
import { join } from "path";

// ── Theme name → import path mapping ──────────────────────────
const THEME_MAP = {
    aura: { name: "Aura", pkg: "@primeuix/themes/aura" },
    material: { name: "Material", pkg: "@primeuix/themes/material" },
    lara: { name: "Lara", pkg: "@primeuix/themes/lara" },
    nora: { name: "Nora", pkg: "@primeuix/themes/nora" },
};

// ── Parse CLI args ─────────────────────────────────────────────
// Usage:
//   node createPreset.mjs --base aura --themes customTheme
//   node createPreset.mjs --base aura --themes backstage frontstage
function parseArgs(argv) {
    const result = { base: "aura", themes: [] };
    let i = 0;
    while (i < argv.length) {
        if (argv[i] === "--base" && argv[i + 1]) {
            result.base = argv[i + 1].toLowerCase();
            i += 2;
        } else if (argv[i] === "--themes") {
            i++;
            while (i < argv.length && !argv[i].startsWith("--")) {
                result.themes.push(argv[i]);
                i++;
            }
        } else {
            i++;
        }
    }
    return result;
}

const { base, themes } = parseArgs(process.argv.slice(2));

if (themes.length === 0) {
    console.error("❌ 請指定至少一個 theme 名稱：--themes <name1> [name2 ...]");
    console.error("   範例：node createPreset.mjs --base aura --themes backstage frontstage");
    process.exit(1);
}

const themeInfo = THEME_MAP[base];
if (!themeInfo) {
    console.error(`❌ 不支援的 base theme：「${base}」`);
    console.error(`   支援的選項：${Object.keys(THEME_MAP).join(", ")}`);
    process.exit(1);
}

// ── Locate src/ ────────────────────────────────────────────────
const srcPath = join(process.cwd(), "src");
try {
    await access(srcPath);
} catch {
    console.error(`❌ 找不到 src/ 資料夾（搜尋位置：${srcPath}）`);
    console.error("   請在含有 src/ 的專案根目錄執行此腳本。");
    process.exit(1);
}

// ── File templates ─────────────────────────────────────────────
const TOKENS_CONTENT = `export const primitive = {};
export const semantic = {};
`;

const COMPONENTS_CONTENT = `export const components = {};
`;

function buildPreset(themeInfo, themeName) {
    const exportName = themeName.charAt(0).toUpperCase() + themeName.slice(1) + "Theme";
    return `import { definePreset } from "@primeuix/themes";
import ${themeInfo.name} from "${themeInfo.pkg}";
import { primitive, semantic } from "./tokens.js";
import { components } from "./components.js";

export const ${exportName} = definePreset(${themeInfo.name}, {
  primitive,
  semantic,
  components,
});
`;
}

// ── Generate folders & files ───────────────────────────────────
const presetRoot = join(srcPath, "config", "primevue-preset");

let created = 0;
let skipped = 0;

// 單主題：直接放在 primevue-preset/，多主題：各自建立子資料夾
const isSingleTheme = themes.length === 1;

for (const themeName of themes) {
    const dir = isSingleTheme ? presetRoot : join(presetRoot, themeName);
    const displayPath = isSingleTheme ? "src/config/primevue-preset/" : `src/config/primevue-preset/${themeName}/`;

    // 若主題資料夾已存在，跳過並警告
    const alreadyExists = await access(dir)
        .then(() => true)
        .catch(() => false);
    if (alreadyExists) {
        console.warn(`⚠️  已存在，略過：${displayPath}`);
        skipped++;
        continue;
    }

    await mkdir(dir, { recursive: true });

    await Promise.all([
        writeFile(join(dir, "tokens.js"), TOKENS_CONTENT, "utf-8"),
        writeFile(join(dir, "components.js"), COMPONENTS_CONTENT, "utf-8"),
        writeFile(join(dir, "preset.js"), buildPreset(themeInfo, themeName), "utf-8"),
    ]);

    console.log(`✅  ${displayPath}`);
    console.log(`     ├── tokens.js`);
    console.log(`     ├── components.js`);
    console.log(`     └── preset.js  (base: ${themeInfo.name})`);
    created++;
}

if (created > 0) {
    console.log(`\n🎉 完成！共建立 ${created} 組設定檔，base theme：${themeInfo.name}`);
}
if (skipped > 0) {
    console.log(`⏭️  已略過 ${skipped} 組（資料夾已存在）`);
}
if (created === 0) {
    process.exit(1);
}
