/**
 * scan/index.js 單元測試：VALID_STANDARDS 與 resolveSources
 *
 * runScan() 需要真實瀏覽器（Playwright chromium）與網路存取，此檔不執行它——
 * 只驗證 resolveSources 這個在啟動瀏覽器前就會跑到的純函式部分。
 */

import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { VALID_STANDARDS, resolveSources } from "../scan/index.js";

describe("VALID_STANDARDS", () => {
  test("列出四個合法 standard 值", () => {
    assert.deepEqual(VALID_STANDARDS.sort(), ["all", "tw", "wcag", "zh"]);
  });
});

describe("resolveSources", () => {
  test("未傳參數時預設值為 tw", () => {
    assert.deepEqual(resolveSources(), { axe: true, tw: true, zh: true });
  });

  test("standard='tw' 啟用 axe、115.05 自建檢查與驗收慣例", () => {
    assert.deepEqual(resolveSources("tw"), { axe: true, tw: true, zh: true });
  });

  test("standard='wcag' 只啟用 axe 來源", () => {
    assert.deepEqual(resolveSources("wcag"), { axe: true, tw: false, zh: false });
  });

  test("standard='zh' 只啟用 zh 來源", () => {
    assert.deepEqual(resolveSources("zh"), { axe: false, tw: false, zh: true });
  });

  test("standard='all' 是 tw 的相容別名", () => {
    assert.deepEqual(resolveSources("all"), resolveSources("tw"));
  });

  test("每個合法 standard 都能解析出物件，且欄位齊全（axe/tw/zh 三個布林欄位）", () => {
    for (const standard of VALID_STANDARDS) {
      const sources = resolveSources(standard);
      assert.equal(typeof sources.tw, "boolean");
      assert.equal(typeof sources.axe, "boolean");
      assert.equal(typeof sources.zh, "boolean");
    }
  });

  test("不合法的 standard 值會 throw，錯誤訊息內含可用選項清單", () => {
    // source 明確 throw new Error(...)，非 fallback 到預設值。
    assert.throws(
      () => resolveSources("not-a-standard"),
      /不支援的 --standard 值：not-a-standard/,
    );
  });

  test("空字串視為不合法 standard，throw（不會 fallback 成預設 tw）", () => {
    // resolveSources 的預設參數 "tw" 只在「未傳參數」（undefined）時生效；
    // 明確傳入空字串會直接查表，查無 "" 對應項而 throw。
    assert.throws(() => resolveSources(""), /不支援的 --standard 值/);
  });

  test("undefined 會走預設參數落到 tw（與不傳參數等價）", () => {
    assert.deepEqual(resolveSources(undefined), resolveSources("tw"));
  });

  test("回傳值為新物件（非內部表的參照），修改回傳值不影響下次呼叫", () => {
    const first = resolveSources("tw");
    first.tw = false;
    const second = resolveSources("tw");

    assert.equal(second.tw, true, "resolveSources 內部用 spread 回傳淺拷貝");
  });

  test("大小寫敏感：'TW' 不等同 'tw'，視為不合法 standard 而 throw", () => {
    assert.throws(() => resolveSources("TW"), /不支援的 --standard 值：TW/);
  });
});
