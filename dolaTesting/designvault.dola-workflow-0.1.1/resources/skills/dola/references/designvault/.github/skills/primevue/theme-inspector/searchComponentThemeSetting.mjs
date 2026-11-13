#!/usr/bin/env node
import { readdir } from "fs/promises";
import { resolve } from "path";
import { pathToFileURL } from "url";

// ── Parse CLI args ─────────────────────────────────────────────
// Usage:
//   node searchComponentThemeSetting.mjs --theme aura --component button
//   node searchComponentThemeSetting.mjs --theme aura              (列出所有可用元件)
function parseArgs(argv) {
    const result = { theme: null, component: null };
    let i = 0;
    while (i < argv.length) {
        if (argv[i] === "--theme" && argv[i + 1]) {
            result.theme = argv[i + 1].toLowerCase();
            i += 2;
        } else if (argv[i] === "--component" && argv[i + 1]) {
            result.component = argv[i + 1].toLowerCase();
            i += 2;
        } else {
            i++;
        }
    }
    return result;
}

const { theme, component } = parseArgs(process.argv.slice(2));

if (!theme) {
    console.error("❌ 請指定主題名稱：--theme <name>");
    console.error("   可用主題：aura, lara, nora, material");
    console.error("   範例：node searchComponentThemeSetting.mjs --theme aura --component button");
    process.exit(1);
}

// ── Validate theme ─────────────────────────────────────────────
const validThemes = ["aura", "lara", "nora", "material"];
if (!validThemes.includes(theme)) {
    console.error(`❌ 不支援的主題「${theme}」`);
    console.error(`   可用主題：${validThemes.join(", ")}`);
    process.exit(1);
}

// ── Resolve @primeuix/themes/dist/{theme}/ ─────────────────────
const themeDistPath = resolve(process.cwd(), "node_modules", "@primeuix", "themes", "dist", theme);

let availableComponents;
try {
    const entries = await readdir(themeDistPath, { withFileTypes: true });
    availableComponents = entries.filter((e) => e.isDirectory() && e.name !== "css" && e.name !== "base").map((e) => e.name);
} catch {
    console.error(`❌ 找不到 @primeuix/themes/dist/${theme}/`);
    console.error("   確認專案已安裝 @primeuix/themes");
    process.exit(1);
}

// ── No component → list all ────────────────────────────────────
if (!component) {
    console.log(`\n主題：${theme}`);
    console.log("可用元件：\n");
    const cols = 4;
    const padded = availableComponents.map((n) => n.padEnd(20));
    for (let i = 0; i < padded.length; i += cols) {
        console.log(padded.slice(i, i + cols).join(""));
    }
    process.exit(0);
}

// ── Validate component ────────────────────────────────────────
if (!availableComponents.includes(component)) {
    console.error(`❌ 找不到元件「${component}」（主題: ${theme}）`);
    console.error(`   可用元件：${availableComponents.join(", ")}`);
    process.exit(1);
}

// ── Load & print component tokens ─────────────────────────────
const componentIndexPath = resolve(themeDistPath, component, "index.mjs");
const mod = await import(pathToFileURL(componentIndexPath).href);
const tokens = mod.default;

function prettyPrint(obj, indent = 0) {
    const pad = "  ".repeat(indent);
    for (const [key, value] of Object.entries(obj)) {
        if (typeof value === "object" && value !== null) {
            console.log(`${pad}${key}:`);
            prettyPrint(value, indent + 1);
        } else {
            console.log(`${pad}${key}: "${value}"`);
        }
    }
}

console.log(`\n主題：${theme} / ${component}`);
console.log("─".repeat(40));
prettyPrint(tokens);
