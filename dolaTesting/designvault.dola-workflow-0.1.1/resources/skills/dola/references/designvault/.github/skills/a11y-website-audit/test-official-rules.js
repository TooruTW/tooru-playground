#!/usr/bin/env node

/**
 * 官方規則評估器 — 報告生成工具
 * 使用方式：
 *   node test-official-rules.js https://example.com
 *   node test-official-rules.js https://example.com --output /path/to/report.md
 */

import runScan from "./scan/index.js";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const url = process.argv[2] || "https://example.com";
const outputArg = process.argv.find((arg, i) =>
  arg === "--output" ? true : false,
);
const outputIndex = process.argv.indexOf("--output");
let outputPath =
  outputIndex !== -1 && outputIndex + 1 < process.argv.length
    ? process.argv[outputIndex + 1]
    : null;

// 如果沒有指定輸出路徑，則使用預設位置：output/checkpoints/
if (!outputPath) {
  const domain = new URL(url).hostname.replace(/^www\./, "");
  const timestamp = new Date().toISOString().split("T")[0]; // YYYY-MM-DD
  const docsPath = path.join(__dirname, "../../output/checkpoints");

  // 確保目錄存在
  if (!fs.existsSync(docsPath)) {
    fs.mkdirSync(docsPath, { recursive: true });
  }

  outputPath = path.join(docsPath, `${timestamp}_${domain}_a11y-report.md`);
}

console.log("🧪 官方規則評估器 — 報告生成");
console.log(`掃描目標：${url}`);
console.log(`輸出位置：${outputPath}\n`);

try {
  const result = await runScan({
    url,
    wcagLevel: "A",
    format: "markdown",
  });

  if (result.success) {
    // 保存報告到文件
    fs.writeFileSync(outputPath, result.report, "utf8");
    console.log("✅ 掃描成功！\n");
    console.log(`📄 報告已保存至：${outputPath}`);

    // 輸出簡要統計
    console.log("\n📊 檢查統計：");
    if (result.data.statistics) {
      const { rulesRun, total, bySeverity } = result.data.statistics;
      console.log(`- 執行規則：${rulesRun} 條，違規 ${total} 條`);
      console.log(`- High ${bySeverity.High}／Medium ${bySeverity.Medium}／Low ${bySeverity.Low}`);
    }
  } else {
    console.error("❌ 掃描失敗");
    console.error(`錯誤：${result.error}`);
    process.exit(1);
  }
} catch (error) {
  console.error("❌ 異常錯誤");
  console.error(error);
  process.exit(1);
}
