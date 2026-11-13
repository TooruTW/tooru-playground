#!/usr/bin/env node
/**
 * Token Validator Module
 * 提供 PrimeVue token 的簡化驗證功能
 * - 寫死值檢測（# 開頭的顏色碼）
 * - 檔案生成檢查
 *
 * CLI 使用方式：
 *   node tokenValidator.mjs [選項]
 *
 * 選項：
 *   -r, --root <path>  指定專案根目錄（預設：當前目錄）
 *   -h, --help         顯示說明
 */

import { existsSync } from "fs";
import { resolve } from "path";

/**
 * 檢測寫死的顏色值
 * @param {Object} json - semantic 或 component 物件
 * @param {Object} primitive - primitive 物件（用於比對）
 * @returns {Object} { shouldFix: [], futureImprovement: [] }
 */
export function detectHardcodedColors(json, primitive = {}) {
    const shouldFix = []; // primitive 中有相同值，應該引用
    const futureImprovement = []; // primitive 中沒有，未來改善項目

    // 收集所有 primitive 中的值
    const primitiveValues = new Set();
    function collectPrimitiveValues(obj) {
        for (const value of Object.values(obj)) {
            if (typeof value === "string" && value.startsWith("#")) {
                primitiveValues.add(value.toLowerCase());
            } else if (typeof value === "object" && value !== null) {
                collectPrimitiveValues(value);
            }
        }
    }
    collectPrimitiveValues(primitive);

    // 檢查 semantic/component 中的寫死值
    function checkValues(obj, path = []) {
        for (const [key, value] of Object.entries(obj)) {
            const currentPath = [...path, key];

            if (typeof value === "string" && value.startsWith("#")) {
                const normalizedValue = value.toLowerCase();

                if (primitiveValues.has(normalizedValue)) {
                    // primitive 中有這個值
                    shouldFix.push({
                        path: currentPath.join("."),
                        value: value,
                        type: "should-fix",
                    });
                } else {
                    // primitive 中沒有
                    futureImprovement.push({
                        path: currentPath.join("."),
                        value: value,
                        type: "future-improvement",
                    });
                }
            } else if (typeof value === "object" && value !== null) {
                checkValues(value, currentPath);
            }
        }
    }

    checkValues(json);
    return { shouldFix, futureImprovement };
}

/**
 * 檢查 parse-json 模組是否已生成檔案
 * @param {string} projectRoot - 專案根目錄路徑
 * @returns {Object} { primitive: boolean, semantic: boolean }
 */
export function checkParsedFiles(projectRoot = process.cwd()) {
    const primitiveFile = resolve(projectRoot, "src/temp/primitive.json");
    const semanticFile = resolve(projectRoot, "src/temp/semantic.json");

    return {
        primitive: existsSync(primitiveFile),
        semantic: existsSync(semanticFile),
        files: {
            primitive: primitiveFile,
            semantic: semanticFile,
        },
    };
}

/**
 * 格式化檢測報告
 * @param {Object} result - detectHardcodedColors 的結果
 * @returns {string} 格式化的報告
 */
export function formatReport(result) {
    const { shouldFix, futureImprovement } = result;
    const lines = [];

    if (shouldFix.length === 0 && futureImprovement.length === 0) {
        return "✅ 未發現寫死的顏色值";
    }

    if (shouldFix.length > 0) {
        lines.push(`⚠️  發現 ${shouldFix.length} 個應修改項目（primitive 中有相同值）：\n`);
        for (const item of shouldFix) {
            lines.push(`• ${item.path}: ${item.value}`);
        }
        lines.push("");
    }

    if (futureImprovement.length > 0) {
        lines.push(`💡 發現 ${futureImprovement.length} 個未來改善項目（建議加入 primitive）：\n`);
        for (const item of futureImprovement) {
            lines.push(`• ${item.path}: ${item.value}`);
        }
    }

    return lines.join("\n");
}

// ═══════════════════════════════════════════════════════════════
// CLI 功能
// ═══════════════════════════════════════════════════════════════

/**
 * 解析命令列參數
 * @param {string[]} argv - process.argv
 * @returns {Object} 解析後的參數
 */
function parseArgs(argv) {
    const result = { projectRoot: process.cwd(), help: false };
    let i = 0;
    while (i < argv.length) {
        if ((argv[i] === "--root" || argv[i] === "-r") && argv[i + 1]) {
            result.projectRoot = argv[i + 1];
            i += 2;
        } else if (argv[i] === "--help" || argv[i] === "-h") {
            result.help = true;
            i++;
        } else {
            i++;
        }
    }
    return result;
}

/**
 * CLI 主函數
 */
async function main() {
    const args = parseArgs(process.argv.slice(2));

    // 顯示說明
    if (args.help) {
        console.log(`
Token Validator - PrimeVue 色彩 token 驗證工具

用法：
  node tokenValidator.mjs [選項]

選項：
  -r, --root <path>  指定專案根目錄（預設：當前目錄）
  -h, --help         顯示此說明

功能：
  1. 檢查 primitive.json 和 semantic.json 是否存在
  2. 檢測寫死的顏色值（# 開頭）
  3. 報告應修改項目和未來改善項目

範例：
  node tokenValidator.mjs
  node tokenValidator.mjs --root /path/to/project
        `);
        process.exit(0);
    }

    // 檢查檔案是否存在
    console.log(`📂 專案根目錄: ${args.projectRoot}\n`);
    const fileCheck = checkParsedFiles(args.projectRoot);

    if (!fileCheck.primitive) {
        console.error(`❌ 找不到 primitive.json: ${fileCheck.files.primitive}`);
        console.error("   請先執行 parse-json 模組生成檔案");
        process.exit(1);
    }

    if (!fileCheck.semantic) {
        console.error(`❌ 找不到 semantic.json: ${fileCheck.files.semantic}`);
        console.error("   請先執行 parse-json 模組生成檔案");
        process.exit(1);
    }

    console.log(`✅ 找到 primitive.json`);
    console.log(`✅ 找到 semantic.json\n`);

    // 讀取檔案
    const { readFile } = await import("fs/promises");
    let primitive, semantic;

    try {
        primitive = JSON.parse(await readFile(fileCheck.files.primitive, "utf-8"));
    } catch (error) {
        console.error(`❌ 無法讀取 primitive.json: ${error.message}`);
        process.exit(1);
    }

    try {
        semantic = JSON.parse(await readFile(fileCheck.files.semantic, "utf-8"));
    } catch (error) {
        console.error(`❌ 無法讀取 semantic.json: ${error.message}`);
        process.exit(1);
    }

    // 執行檢測
    console.log("🔍 開始檢測 semantic tokens...\n");
    const result = detectHardcodedColors(semantic, primitive);

    // 輸出報告
    console.log(formatReport(result));

    // 根據結果設定退出碼
    if (result.shouldFix.length > 0) {
        console.log("\n⚠️  發現需要修改的項目，請使用 token 引用取代寫死值");
        process.exit(1);
    } else {
        console.log("\n✅ 檢測完成");
        process.exit(0);
    }
}

// 檢測是否直接執行（非 import）
if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, "/")}`) {
    main().catch((error) => {
        console.error("❌ 執行錯誤：", error.message);
        console.error(error.stack);
        process.exit(1);
    });
}
