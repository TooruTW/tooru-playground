/**
 * AccessibilityScanner.validateURL 單元測試
 *
 * scanner.js 的其餘部分（scan/runAxe/runZHRules）都依賴 chromium.launch()
 * 且無法注入替身，故不做單元測試。validateURL 是唯一不需要瀏覽器就能
 * 呼叫到的純方法（建構子只存欄位，不啟動任何東西）。
 */

import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { AccessibilityScanner } from "../scan/scanner.js";

describe("AccessibilityScanner.validateURL", () => {
  test("合法的 URL 回傳 true", () => {
    const scanner = new AccessibilityScanner({ url: "https://example.com" });

    assert.equal(scanner.validateURL("https://example.com"), true);
  });

  test("不合法的 URL 拋出包含原始字串的錯誤", () => {
    const scanner = new AccessibilityScanner({ url: "not-a-url" });

    assert.throws(
      () => scanner.validateURL("not-a-url"),
      (err) => {
        assert.match(err.message, /無效的 URL/);
        assert.match(err.message, /not-a-url/);
        return true;
      },
    );
  });

  test("空字串視為不合法 URL", () => {
    const scanner = new AccessibilityScanner({ url: "" });

    assert.throws(() => scanner.validateURL(""));
  });

  // SKILL.md / SKILL-DETAIL.md 均宣告 URL 需含 http/https 協定。語法上合法
  // 但協定不符（ftp:、mailto:、javascript: 等）一律視為無效——尤其
  // javascript: 若通過驗證會流向 page.goto()，是比單純契約不符更嚴重的漏洞。
  test("合法語法但非 http/https 協定的 URL（ftp:）視為不合法", () => {
    const scanner = new AccessibilityScanner({ url: "ftp://example.com" });

    assert.throws(
      () => scanner.validateURL("ftp://example.com"),
      (err) => {
        assert.match(err.message, /無效的 URL/);
        assert.match(err.message, /ftp:\/\/example\.com/);
        return true;
      },
    );
  });

  test("javascript: 協定視為不合法（避免流向 page.goto() 執行任意腳本）", () => {
    const scanner = new AccessibilityScanner({ url: "javascript:alert(1)" });

    assert.throws(
      () => scanner.validateURL("javascript:alert(1)"),
      /無效的 URL：javascript:alert\(1\)/,
    );
  });

  test("mailto: 協定視為不合法", () => {
    const scanner = new AccessibilityScanner({ url: "mailto:a@b.com" });

    assert.throws(
      () => scanner.validateURL("mailto:a@b.com"),
      /無效的 URL：mailto:a@b\.com/,
    );
  });

  test("https:// 協定的合法 URL 回傳 true", () => {
    const scanner = new AccessibilityScanner({ url: "https://ok.example" });

    assert.equal(scanner.validateURL("https://ok.example"), true);
  });
});
