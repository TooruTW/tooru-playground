#!/usr/bin/env node
/**
 * updateToken.mjs — PrimeVue Preset 色彩初始導入工具
 *
 * 功能：將設計稿色票（JSON）寫入指定 tokens.js 的 primitive 區塊
 * 限制：只做初次導入，已有同名 key 時終止並提示改走 SKILL
 *
 * 使用方式：
 *   node updateToken.mjs --file <tokens.js路徑> --input <JSON字串 或 .json檔路徑>
 *
 * 範例：
 *   node updateToken.mjs --file ./src/config/primevue-preset/backstage/tokens.js --input ./colors.json
 *   node updateToken.mjs --file ./src/config/primevue-preset/backstage/tokens.js --input '{"color01":{"100":"#F5F9F8","500":"#50B4B0"}}'
 */

import { readFile, writeFile, access } from "fs/promises";
import { resolve } from "path";

// ── Parse CLI args ──────────────────────────────────────────────
function parseArgs(argv) {
    const result = { file: null, input: null };
    let i = 0;
    while (i < argv.length) {
        if (argv[i] === "--file" && argv[i + 1]) {
            result.file = argv[i + 1];
            i += 2;
        } else if (argv[i] === "--input" && argv[i + 1]) {
            result.input = argv[i + 1];
            i += 2;
        } else {
            i++;
        }
    }
    return result;
}

const { file: fileArg, input: inputArg } = parseArgs(process.argv.slice(2));

// ── Validate required args ──────────────────────────────────────
if (!fileArg || !inputArg) {
    console.error("❌ 缺少必要參數");
    console.error("   用法：node updateToken.mjs --file <tokens.js路徑> --input <JSON字串 或 .json路徑>");
    console.error("   範例：node updateToken.mjs --file ./src/config/primevue-preset/backstage/tokens.js --input ./colors.json");
    process.exit(1);
}

// ── Resolve & check tokens.js ───────────────────────────────────
const resolvedFilePath = resolve(process.cwd(), fileArg);

try {
    await access(resolvedFilePath);
} catch {
    console.error(`❌ 找不到檔案：${resolvedFilePath}`);
    process.exit(1);
}

// ── Parse --input（JSON 字串 或 .json 檔案路徑）────────────────
let inputData;
try {
    // 先嘗試直接 parse（JSON 字串）
    inputData = JSON.parse(inputArg);
} catch {
    // parse 失敗 → 當作檔案路徑處理
    try {
        const resolvedInputPath = resolve(process.cwd(), inputArg);
        const content = await readFile(resolvedInputPath, "utf-8");
        inputData = JSON.parse(content);
    } catch (e) {
        console.error(`❌ 無法解析 --input：${e.message}`);
        console.error("   請確認為有效 JSON 字串，或可讀取的 .json 檔案路徑");
        process.exit(1);
    }
}

// ── 格式驗證 ────────────────────────────────────────────────────
const TOKEN_REF_RE = /^\{[^{}]+\}$/; // 偵測 {token.ref} 格式

function validateInput(obj, path = "") {
    const errors = [];

    if (obj === null || typeof obj !== "object" || Array.isArray(obj)) {
        errors.push(`${path || "root"} 必須是 plain object（不可為 array 或 null）`);
        return errors;
    }

    for (const [key, value] of Object.entries(obj)) {
        const currentPath = path ? `${path}.${key}` : key;

        if (typeof value === "string") {
            if (TOKEN_REF_RE.test(value)) {
                errors.push(`${currentPath}: primitive 不允許 token 引用格式 "${value}"，請填入實際 CSS 值`);
            }
        } else if (Array.isArray(value)) {
            errors.push(`${currentPath}: 不允許陣列值`);
        } else if (typeof value === "object" && value !== null) {
            errors.push(...validateInput(value, currentPath));
        } else {
            errors.push(`${currentPath}: 值型別「${typeof value}」不被允許，僅接受 string 或巢狀 object`);
        }
    }

    return errors;
}

const validationErrors = validateInput(inputData);
if (validationErrors.length > 0) {
    console.error("❌ 輸入格式驗證失敗：");
    validationErrors.forEach((e) => console.error(`   • ${e}`));
    process.exit(1);
}

// ── 讀取 tokens.js 原始內容 ─────────────────────────────────────
const fileContent = await readFile(resolvedFilePath, "utf-8");

// ── 靜態解析 primitive 區塊 ─────────────────────────────────────
// 用字元逐一掃描（追蹤括號深度），不 eval，不 import
function parsePrimitiveBlock(content) {
    const headerRE = /export\s+const\s+primitive\s*=\s*\{/;
    const match = headerRE.exec(content);
    if (!match) return null;

    const blockStart = match.index + match[0].length; // 開頭 { 後的位置

    // 追蹤括號深度找到 primitive 的結尾 }
    let depth = 1;
    let i = blockStart;
    while (i < content.length && depth > 0) {
        const ch = content[i];
        if (ch === "{") depth++;
        else if (ch === "}") depth--;
        i++;
    }
    const blockEnd = i - 1; // 結尾 } 的位置
    const blockBody = content.slice(blockStart, blockEnd);

    // 提取頂層 key（縮排 2 空格的第一層屬性）
    // 支援：  keyName:  /  "key-name":  / 純數字 key
    const topLevelKeyRE = /^  (?:"([^"]+)"|'([^']+)'|([a-zA-Z_$][a-zA-Z0-9_$]*))\s*:/gm;
    const keys = new Set();
    let km;
    while ((km = topLevelKeyRE.exec(blockBody)) !== null) {
        keys.add(km[1] ?? km[2] ?? km[3]);
    }

    return { keys, blockEnd };
}

const primitiveInfo = parsePrimitiveBlock(fileContent);
if (!primitiveInfo) {
    console.error("❌ 找不到 `export const primitive = {` 區塊");
    console.error("   請確認 tokens.js 格式符合 createPreset 產生的結構");
    process.exit(1);
}

// ── Key 衝突檢查 ────────────────────────────────────────────────
const inputKeys = Object.keys(inputData);
const conflicts = inputKeys.filter((k) => primitiveInfo.keys.has(k));

if (conflicts.length > 0) {
    console.error("偵測到重覆內容");
    console.error("此腳本僅用於初次設定或大量覆蓋");
    console.error("若要大量修改請清空設定檔中的 primitive 物件的內容");
    process.exit(1);
}

// ── 將 input 物件轉成 JS 原始碼字串 ────────────────────────────
function formatKey(key) {
    if (/^\d+$/.test(key)) return key; // 純數字：100
    if (/^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(key)) return key; // 合法識別符
    return `"${key}"`; // 其他：加引號
}

function objToJsSource(obj, indent = 2) {
    const pad = " ".repeat(indent);
    const lines = [];

    for (const [key, value] of Object.entries(obj)) {
        const k = formatKey(key);
        if (typeof value === "string") {
            lines.push(`${pad}${k}: "${value}",`);
        } else if (typeof value === "object" && value !== null) {
            lines.push(`${pad}${k}: {`);
            lines.push(objToJsSource(value, indent + 2));
            lines.push(`${pad}},`);
        }
    }

    return lines.join("\n");
}

const newBlock = `\n  // ===== 色彩系統（初始導入）=====\n` + objToJsSource(inputData) + "\n";

// ── 寫入 primitive 結尾 } 前 ────────────────────────────────────
const updatedContent = fileContent.slice(0, primitiveInfo.blockEnd) + newBlock + fileContent.slice(primitiveInfo.blockEnd);

await writeFile(resolvedFilePath, updatedContent, "utf-8");

// ── 成功輸出 ────────────────────────────────────────────────────
console.log("✅ 成功寫入 primitive：");
inputKeys.forEach((k) => console.log(`   + ${k}`));
console.log(`\n   檔案：${resolvedFilePath}`);
