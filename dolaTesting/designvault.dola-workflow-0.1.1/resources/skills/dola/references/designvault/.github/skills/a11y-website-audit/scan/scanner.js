/**
 * Scanner: Playwright + axe-core 無障礙掃描核心
 */

import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { chromium } from "playwright";
import { runAllZHChecks } from "./rules/zh-rules-checker.js";

const require = createRequire(import.meta.url);
const axeCore = require("axe-core");

export const AXE_VERSION = axeCore.version;
const AXE_SOURCE = readFileSync(require.resolve("axe-core/axe.min.js"), "utf-8");
const AXE_TAGS = new Set(axeCore.getRules().flatMap((r) => r.tags));

/* WCAG 等級 → axe tag（只保留本版 axe 實際存在的 tag） */
const LEVEL_TAGS = {
  A: ["wcag2a", "wcag21a", "wcag22a"],
  AA: ["wcag2aa", "wcag21aa", "wcag22aa"],
  AAA: ["wcag2aaa", "wcag21aaa", "wcag22aaa"],
};

export function axeTagsForLevel(level = "AA") {
  const order = ["A", "AA", "AAA"];
  const idx = order.indexOf(level);
  if (idx === -1) throw new Error(`不支援的 WCAG 等級：${level}`);
  return order
    .slice(0, idx + 1)
    .flatMap((l) => LEVEL_TAGS[l])
    .filter((t) => AXE_TAGS.has(t));
}

export function buildAxeRunOptions(level = "AA", extraRules = []) {
  return {
    runOnly: { type: "tag", values: axeTagsForLevel(level) },
    rules: Object.fromEntries(extraRules.map((id) => [id, { enabled: true }])),
    resultTypes: ["violations"],
  };
}

export class AccessibilityScanner {
  constructor(options = {}) {
    this.url = options.url;
    this.wcagLevel = options.wcagLevel || "AA";
    this.timeout = options.timeout || 60000;
    this.waitForSelector = options.waitForSelector;
    this.skipImages = options.skipImages || false;
    this.ignoreHttpsErrors = options.ignoreHttpsErrors || false;
    this.extraAxeRules = options.extraAxeRules || [];
    this.sources = options.sources || { axe: true, tw: true, zh: true };
    this.page = null;
    this.browser = null;
  }

  validateURL(url) {
    let parsed;
    try {
      parsed = new URL(url);
    } catch (e) {
      throw new Error(`無效的 URL：${url}`, { cause: e });
    }
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      throw new Error(`無效的 URL：${url}`);
    }
    return true;
  }

  async scan() {
    let browser, page;

    try {
      this.validateURL(this.url);

      console.log(`正在掃描...（預期 30-60 秒）`);
      console.log(`URL：${this.url}`);
      console.log(`等級：WCAG 2.2 ${this.wcagLevel}`);

      browser = await chromium.launch({ headless: true });
      const context = await browser.newContext({
        bypassCSP: true,
        ignoreHTTPSErrors: this.ignoreHttpsErrors,
      });
      page = await context.newPage();
      this.page = page;
      this.browser = browser;

      page.setDefaultNavigationTimeout(this.timeout);
      page.setDefaultTimeout(this.timeout);

      // 攔截圖片需在載入頁面前設定
      if (this.skipImages) {
        await page.route("**/*.{png,jpg,jpeg,gif,svg,webp,avif}", (route) =>
          route.abort(),
        );
      }

      console.log("正在載入頁面...");
      await page.goto(this.url, { waitUntil: "load", timeout: this.timeout });

      if (this.waitForSelector) {
        console.log(`等待選擇器：${this.waitForSelector}`);
        await page.waitForSelector(this.waitForSelector, {
          timeout: this.timeout,
        });
      }

      const failedSources = [];

      let axeResults = null;
      if (this.sources.axe) {
        console.log("執行 axe-core 掃描...");
        try {
          axeResults = await this.runAxe(page);
        } catch (e) {
          console.warn(`axe-core 掃描失敗：${e.message}`);
          failedSources.push({ source: "axe", error: e.message });
        }
      }

      let zhResults = [];
      if (this.sources.zh) {
        console.log("執行驗收慣例（ZH）檢查...");
        try {
          zhResults = await runAllZHChecks(page);
        } catch (e) {
          console.warn(`ZH 檢查失敗：${e.message}`);
          failedSources.push({ source: "zh", error: e.message });
        }
      }

      console.log("掃描完成！");
      return {
        url: this.url,
        scannedAt: new Date().toISOString(),
        wcagLevel: this.wcagLevel,
        wcagViolations: axeResults?.violations || [],
        axe: axeResults
          ? {
              version: axeResults.axeVersion,
              tags: axeResults.runTags,
              rulesRun:
                (axeResults.violations?.length || 0) +
                (axeResults.passes?.length || 0) +
                (axeResults.incomplete?.length || 0),
              passes: (axeResults.passes || []).map((p) => ({
                id: p.id,
                tags: p.tags,
              })),
              incomplete: (axeResults.incomplete || []).map((p) => p.id),
            }
          : null,
        twViolations: zhResults,
        failedSources,
      };
    } catch (error) {
      if (error.message.includes("ERR_NAME_NOT_RESOLVED")) {
        throw new Error(`連線失敗：無法連接到 ${this.url}（主機名解析失敗）`, {
          cause: error,
        });
      } else if (/ERR_CERT_|ERR_SSL_/.test(error.message)) {
        throw new Error(
          `HTTPS 憑證錯誤：無法信任 ${this.url} 的憑證。若是信任的開發環境（如本機自簽憑證），可加上 --ignore-https-errors 略過憑證檢查`,
          { cause: error },
        );
      } else if (error.message.includes("Timeout")) {
        throw new Error(
          `頁面載入逾時：該網站載入超過 ${this.timeout}ms，建議檢查網路連線或稍後重試`,
          { cause: error },
        );
      }
      throw error;
    } finally {
      // page 保留給台灣自建檢查使用，由 cleanup() 關閉
      if (!(this.page && this.browser)) {
        if (page) await page.close();
        if (browser) await browser.close();
      }
    }
  }

  /* 注入本機 axe-core 並依等級執行；失敗即拋出，交由呼叫端列入 failedSources */
  async runAxe(page) {
    await page.addScriptTag({ content: AXE_SOURCE });
    const version = await page.evaluate(() => window.axe?.version);
    if (!version) throw new Error("axe-core 注入失敗：window.axe 不存在");

    const options = buildAxeRunOptions(this.wcagLevel, this.extraAxeRules);
    const results = await page.evaluate(
      (opts) => window.axe.run(document, opts),
      options,
    );

    console.log(`   axe-core ${version}，tags：${options.runOnly.values.join(", ")}`);
    console.log(`   違規 ${(results.violations || []).length} 條規則`);
    return { ...results, axeVersion: version, runTags: options.runOnly.values };
  }

  async cleanup() {
    if (this.page) {
      await this.page.close().catch(() => {});
      this.page = null;
    }
    if (this.browser) {
      await this.browser.close().catch(() => {});
      this.browser = null;
    }
  }
}

export default AccessibilityScanner;
