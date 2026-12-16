/**
 * CLI 契約單元測試：驗證 SKILL.md 宣告的輸入契約與 bin/a11y-website-audit.js
 * 實際 parsing/validation 行為是否一致。
 *
 * 安全邊界：每一個測試都必須在 chromium.launch() 之前終止。依 scan/index.js
 * 與 scan/scanner.js 的實際控制流：
 *
 *   bin/a11y-website-audit.js action()
 *     -> runScan()                              [scan/index.js]
 *          -> resolveSources(standard)           同步、可丟出錯誤 —— 在
 *                                                 AccessibilityScanner 建構之前
 *          -> new AccessibilityScanner(...)
 *          -> scanner.scan()                     [scan/scanner.js]
 *               -> this.validateURL(this.url)    同步、可丟出錯誤 —— 在
 *                                                 chromium.launch() 之前
 *               -> chromium.launch()             *** 絕對不可到達 ***
 *
 * 因此只要 URL 不合法（validateURL 拋錯）或 --standard 不合法
 * （resolveSources 拋錯），流程必定在啟動瀏覽器前終止，可安全驗證。
 * 每一個 spawnSync 呼叫都帶明確 timeout，且測試會用執行耗時（遠低於瀏覽器
 * 啟動所需的數秒）佐證瀏覽器確實沒有被啟動。
 */

import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import fs from "node:fs";
import os from "node:os";

const __dirname = dirname(fileURLToPath(import.meta.url));
const CLI_PATH = join(__dirname, "..", "bin", "a11y-website-audit.js");
const PKG_PATH = join(__dirname, "..", "package.json");
const pkg = JSON.parse(fs.readFileSync(PKG_PATH, "utf-8"));

// 任何一次呼叫若真的觸及 chromium.launch()，耗時會落在數秒等級（頁面載入逾時
// 設定為 60000ms，且啟動 headless chromium 本身就要 1 秒以上）。這裡的
// SAFE_MS 是「必定發生在啟動瀏覽器之前」的觀察上界，留了寬鬆餘裕以避免 CI
// 機器效能差異造成誤判，但仍遠低於一次真實瀏覽器啟動 + 網路請求的耗時。
const SAFE_MS = 5000;
const SPAWN_TIMEOUT_MS = 8000;

/**
 * 呼叫真正的 CLI 進入點（bin/a11y-website-audit.js），並回傳結果與耗時。
 * stdio 明確設為 pipe/ignore，避免意外繼承測試執行器的 stdin。
 */
function runCli(args) {
  const start = Date.now();
  const result = spawnSync(process.execPath, [CLI_PATH, ...args], {
    cwd: join(__dirname, ".."),
    timeout: SPAWN_TIMEOUT_MS,
    encoding: "utf-8",
    stdio: ["ignore", "pipe", "pipe"],
  });
  const elapsedMs = Date.now() - start;
  return { ...result, elapsedMs };
}

describe("CLI 契約：參數解析與驗證（缺少必要參數 / --help / --version）", () => {
  test("缺少 url 參數：commander 於 parse 階段直接失敗，不進入 action", () => {
    const r = runCli([]);

    assert.notEqual(r.status, 0);
    assert.match(r.stderr, /missing required argument 'url'/);
    // action 內第一行 console.log 的橫幅不應出現：證明失敗發生在 action 執行前。
    assert.doesNotMatch(r.stdout, /a11y-website-audit v/);
    assert.ok(
      r.elapsedMs < SAFE_MS,
      `expected fast failure, took ${r.elapsedMs}ms`,
    );
  });

  test("--help：列出 url/standard/level/format/output/checkpoint/skip-images，且預設值與 SKILL.md 一致", () => {
    const r = runCli(["--help"]);

    assert.equal(r.status, 0);
    assert.match(r.stdout, /Usage: a11y-website-audit/);
    assert.match(r.stdout, /--standard <standard>/);
    assert.match(r.stdout, /--level <level>/);
    assert.match(r.stdout, /--format <format>/);
    assert.match(r.stdout, /--output <path>/);
    assert.match(r.stdout, /--checkpoint/);
    assert.match(r.stdout, /--skip-images/);
    // SKILL.md 宣告的預設值：standard=tw, level=AA, format=markdown。
    // commander 的 help 排版會在較長的說明文字後自動換行，"default:" 與值之間
    // 可能夾著換行 + 縮排空白（不是單一空格），故用 \s* 而非字面空格。
    assert.match(r.stdout, /--standard[\s\S]*?default:\s*"tw"/);
    assert.match(r.stdout, /--level[\s\S]*?default:\s*"AA"/);
    assert.match(r.stdout, /--format[\s\S]*?default:\s*"markdown"/);
    assert.ok(r.elapsedMs < SAFE_MS, `took ${r.elapsedMs}ms`);
  });

  test("--version：回報 package.json 中的版本號", () => {
    const r = runCli(["--version"]);

    assert.equal(r.status, 0);
    assert.equal(r.stdout.trim(), pkg.version);
    assert.ok(r.elapsedMs < SAFE_MS, `took ${r.elapsedMs}ms`);
  });

  test("未知旗標：commander 於 parse 階段拒絕，不進入 action", () => {
    const r = runCli(["--bogus-flag", "https://example.invalid"]);

    assert.notEqual(r.status, 0);
    assert.match(r.stderr, /unknown option '--bogus-flag'/);
    assert.doesNotMatch(r.stdout, /a11y-website-audit v/);
    assert.ok(r.elapsedMs < SAFE_MS, `took ${r.elapsedMs}ms`);
  });
});

describe("CLI 契約：url 驗證（SKILL.md 宣告 required，需含 http/https 協定）", () => {
  test("url 沒有協定（如 example.com）：validateURL 於啟動瀏覽器前拋錯", () => {
    const r = runCli(["example.com", "--standard", "tw"]);

    assert.equal(r.status, 1);
    assert.match(r.stderr, /無效的 URL：example\.com/);
    assert.ok(
      r.elapsedMs < SAFE_MS,
      `expected failure before chromium.launch, took ${r.elapsedMs}ms`,
    );
  });

  test("格式錯誤的 url（含空白）：validateURL 於啟動瀏覽器前拋錯", () => {
    const r = runCli(["not a url", "--standard", "tw"]);

    assert.equal(r.status, 1);
    assert.match(r.stderr, /無效的 URL：not a url/);
    assert.ok(r.elapsedMs < SAFE_MS, `took ${r.elapsedMs}ms`);
  });

  test("空字串 url：commander 視為「已提供」的參數，validateURL 仍會拋錯", () => {
    const r = runCli(["", "--standard", "tw"]);

    assert.equal(r.status, 1);
    // 不是 commander 的 missing-argument 錯誤，而是 validateURL 的「無效的 URL」錯誤。
    assert.doesNotMatch(r.stderr, /missing required argument/);
    assert.match(r.stderr, /無效的 URL：/);
    assert.ok(r.elapsedMs < SAFE_MS, `took ${r.elapsedMs}ms`);
  });

  // validateURL 會將解析後的 protocol 限定為 http/https，符合 SKILL.md /
  // SKILL-DETAIL.md「需含 http/https 協定」的宣告。直接測 validateURL 本身
  // （純函式、不啟動瀏覽器，與既有 scanner-validate-url.unit.test.js 同一手法）。
  test("validateURL 拒絕非 http/https 協定（ftp:、javascript:、mailto:），接受 http/https", async () => {
    const { AccessibilityScanner } = await import("../scan/scanner.js");
    const scanner = new AccessibilityScanner({ url: "https://ok.example" });

    assert.throws(
      () => scanner.validateURL("ftp://example.com"),
      /無效的 URL：ftp:\/\/example\.com/,
    );
    assert.throws(
      () => scanner.validateURL("javascript:alert(1)"),
      /無效的 URL：javascript:alert\(1\)/,
    );
    assert.throws(
      () => scanner.validateURL("mailto:a@b.com"),
      /無效的 URL：mailto:a@b\.com/,
    );
    assert.equal(scanner.validateURL("https://ok.example"), true);
  });
});

describe("CLI 契約：--standard 列舉驗證（tw / wcag / zh / all，預設 tw）", () => {
  test("不合法的 --standard 值：resolveSources 於啟動瀏覽器前拋錯", () => {
    const r = runCli(["https://example.invalid", "--standard", "bogus"]);

    assert.equal(r.status, 1);
    assert.match(
      r.stderr,
      /不支援的 --standard 值：bogus（可用：tw \| wcag \| zh \| all）/,
    );
    assert.ok(
      r.elapsedMs < SAFE_MS,
      `expected failure before chromium.launch, took ${r.elapsedMs}ms`,
    );
  });

  test("--standard 值大小寫錯誤（WCAG）：同樣被拒絕，不會靜默 fallback", () => {
    const r = runCli(["not a url", "--standard", "WCAG"]);

    assert.equal(r.status, 1);
    assert.match(r.stderr, /不支援的 --standard 值：WCAG/);
    // 確認不是「無效的 URL」錯誤先出現：resolveSources 在 validateURL 之前執行，
    // 若這裡看到的是 URL 錯誤，代表 standard 被靜默接受、還往下跑了。
    assert.doesNotMatch(r.stderr, /無效的 URL/);
  });

  test("--wcag-only（deprecated）會覆蓋不合法的 --standard 並印出警告", () => {
    // url 刻意用格式錯誤的字串：即使 --wcag-only 把 standard 覆蓋成合法值
    // 讓流程通過 resolveSources，仍會在 validateURL 這一步（啟動瀏覽器前）
    // 安全地終止。
    const r = runCli(["not a url", "--wcag-only", "--standard", "bogus"]);

    // console.warn 寫到 stderr（不是 stdout）——两条訊息會一起出現在 stderr。
    assert.match(
      r.stderr,
      /--wcag-only 已過時，請改用 --standard wcag。本次以 --standard wcag 執行。/,
    );
    // 錯誤訊息應為 URL 驗證失敗（代表已越過 resolveSources，即 standard
    // 已被覆蓋為合法值 "wcag"），而不是 standard 驗證失敗。
    assert.match(r.stderr, /無效的 URL：not a url/);
    assert.doesNotMatch(r.stderr, /不支援的 --standard 值/);
    assert.ok(r.elapsedMs < SAFE_MS, `took ${r.elapsedMs}ms`);
  });
});

describe("CLI 契約：--level 列舉驗證（A / AA / AAA，預設 AA）", () => {
  // --level 現在用 commander 的 Option#choices() 限制為 A/AA/AAA，於 parse
  // 階段直接拒絕，連 action 都不會進入，遑論 validateURL 或啟動瀏覽器。
  test("不合法的 --level 值：commander 於 parse 階段直接拒絕", () => {
    const r = runCli([
      "https://example.invalid",
      "--standard",
      "tw",
      "--level",
      "BOGUS-LEVEL",
    ]);

    assert.equal(r.status, 1);
    assert.match(
      r.stderr,
      /error: option '--level <level>' argument 'BOGUS-LEVEL' is invalid\. Allowed choices are A, AA, AAA\./,
    );
    assert.doesNotMatch(r.stdout, /a11y-website-audit v/);
    assert.ok(
      r.elapsedMs < SAFE_MS,
      `expected fast failure, took ${r.elapsedMs}ms`,
    );
  });

  // --level 是否實際影響 axe 規則範圍，由 tests/browser.integration.test.js 以真實瀏覽器驗證
});

describe("CLI 契約：--format 列舉驗證（markdown / json，預設 markdown）", () => {
  // --format 現在用 commander 的 Option#choices() 限制為 markdown/json，於
  // parse 階段直接拒絕，不會進入 action，Formatter.format() 的 if/else
  // fallback 分支因此在 CLI 路徑上永遠不會被非法值觸及。
  test("不合法的 --format 值：commander 於 parse 階段直接拒絕", () => {
    const r = runCli([
      "https://example.invalid",
      "--standard",
      "tw",
      "--format",
      "yaml",
    ]);

    assert.equal(r.status, 1);
    assert.match(
      r.stderr,
      /error: option '--format <format>' argument 'yaml' is invalid\. Allowed choices are markdown, json\./,
    );
    assert.doesNotMatch(r.stdout, /a11y-website-audit v/);
    assert.ok(r.elapsedMs < SAFE_MS, `took ${r.elapsedMs}ms`);
  });

  // UNTESTABLE: 上面的測試只證明 CLI 解析階段會拒絕非法值。Formatter 類別
  // 本身接受任意 formatType 字串時是否真的 fallback 成 markdown，屬於
  // formatter.unit.test.js 的範圍（不透過 CLI），或是透過完整 CLI scan
  // 觀察實際輸出格式——後者必然啟動 chromium。依安全邊界規則不編造繞道
  // 方式，此處標記為 UNTESTABLE。
  test(
    "UNTESTABLE: --format 不合法值最終落在 markdown 或 json 需觀察 scan 輸出，需啟動瀏覽器",
    { skip: "UNTESTABLE：需要完整 scan() 才能觀察輸出格式，會啟動 chromium，依安全邊界不可測" },
    () => {
      assert.ok(true);
    },
  );
});

describe("CLI 契約：--output（若觸發須寫到 OS temp 路徑，並清理）", () => {
  test("不合法 --standard 搭配 --output：resolveSources 先拋錯，--output 指定的檔案不會被建立", () => {
    const outputPath = join(
      os.tmpdir(),
      `a11y-cli-contract-test-${process.pid}-${Date.now()}.md`,
    );

    try {
      const r = runCli([
        "https://example.invalid",
        "--standard",
        "bogus",
        "--output",
        outputPath,
      ]);

      assert.equal(r.status, 1);
      assert.match(r.stderr, /不支援的 --standard 值：bogus/);
      assert.equal(
        fs.existsSync(outputPath),
        false,
        "--output 檔案不應該在驗證失敗時被建立",
      );
    } finally {
      fs.rmSync(outputPath, { force: true });
    }
  });
});

describe("CLI 契約：--ignore-https-errors（預設關，僅限信任的開發環境）", () => {
  test("--help 列出旗標並註明僅限信任的開發環境", () => {
    const r = runCli(["--help"]);

    assert.equal(r.status, 0);
    assert.match(r.stdout, /--ignore-https-errors/);
    assert.match(r.stdout, /trusted dev environments only/);
  });

  test("旗標可被解析（不視為未知旗標），之後才由 URL 驗證擋下", () => {
    const r = runCli(["--ignore-https-errors", "example.com"]);

    assert.equal(r.status, 1);
    assert.doesNotMatch(r.stderr, /unknown option/);
    assert.match(r.stderr, /無效的 URL：example\.com/);
    assert.ok(r.elapsedMs < SAFE_MS, `took ${r.elapsedMs}ms`);
  });
});
