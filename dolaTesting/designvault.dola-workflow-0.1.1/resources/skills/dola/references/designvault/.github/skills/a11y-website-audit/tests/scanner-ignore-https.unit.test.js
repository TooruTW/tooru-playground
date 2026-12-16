/* Scanner：--ignore-https-errors 旗標傳遞 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { AccessibilityScanner } from "../scan/scanner.js";

test("ignoreHttpsErrors 預設關閉", () => {
  assert.equal(new AccessibilityScanner({ url: "https://x.test" }).ignoreHttpsErrors, false);
});

test("ignoreHttpsErrors 由選項開啟", () => {
  assert.equal(
    new AccessibilityScanner({ url: "https://x.test", ignoreHttpsErrors: true }).ignoreHttpsErrors,
    true,
  );
});
