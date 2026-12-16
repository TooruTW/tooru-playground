#!/usr/bin/env node
import fs from "fs";
import path from "path";

// 腳本執行位置視為專案根目錄，或接受第一個參數作為目標路徑
const projectRoot = process.argv[2] ? path.resolve(process.argv[2]) : process.cwd();

const devNoteDir = path.join(projectRoot, "develop-note");
const checklistMd = path.join(devNoteDir, "improve-checklist.md");
const gitignorePath = path.join(projectRoot, ".gitignore");

// ---------- 1. 建立 develop-note/ ----------
if (!fs.existsSync(devNoteDir)) {
    fs.mkdirSync(devNoteDir, { recursive: true });
    console.log("✔ 建立資料夾：develop-note/");
} else {
    console.log("  資料夾已存在：develop-note/");
}

// ---------- 2. 建立 improve-checklist.md ----------
if (!fs.existsSync(checklistMd)) {
    const today = new Date().toISOString().slice(0, 10); // YYYY-MM-DD
    const template = `# PrimeVue 改善清單

## 未改善

<!-- 格式：- [ ] [auto|user] {說明}（{YYYY-MM-DD}） -->

## 已改善

<!-- 格式：- [x] [auto|user] {原說明}（改善：{YYYY-MM-DD}） -->
`;
    fs.writeFileSync(checklistMd, template, "utf-8");
    console.log(`✔ 建立檔案：develop-note/improve-checklist.md`);
} else {
    console.log("  檔案已存在：develop-note/improve-checklist.md（略過）");
}

// ---------- 3. 確保 .gitignore 包含 develop-note/ ----------
const gitignoreEntry = "develop-note/";

if (fs.existsSync(gitignorePath)) {
    const content = fs.readFileSync(gitignorePath, "utf-8");
    const lines = content.split("\n").map((l) => l.trim());
    if (!lines.includes(gitignoreEntry)) {
        const separator = content.endsWith("\n") ? "" : "\n";
        fs.appendFileSync(gitignorePath, `${separator}${gitignoreEntry}\n`, "utf-8");
        console.log("✔ 已將 develop-note/ 加入 .gitignore");
    } else {
        console.log("  .gitignore 已包含 develop-note/（略過）");
    }
} else {
    fs.writeFileSync(gitignorePath, `${gitignoreEntry}\n`, "utf-8");
    console.log("✔ 建立 .gitignore 並加入 develop-note/");
}

console.log("\n完成。請在目標專案中執行此腳本，或傳入專案路徑：");
console.log("  node createCheckLisk.mjs [/path/to/project]");
