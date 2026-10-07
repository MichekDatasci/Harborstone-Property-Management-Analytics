import test from "node:test";
import assert from "node:assert/strict";
import { normalizeKenyanPhone, kes, escapeHtml, settledStatus } from "../utils.js";

test("normalizes Kenyan phone numbers", () => {
  assert.equal(normalizeKenyanPhone("0712345678"), "254712345678");
  assert.equal(normalizeKenyanPhone("+254 712 345 678"), "254712345678");
  assert.equal(normalizeKenyanPhone("712345678"), "254712345678");
  assert.equal(normalizeKenyanPhone("0112345678"), "254112345678");
  assert.equal(normalizeKenyanPhone("12345"), "");
  assert.equal(normalizeKenyanPhone("0212345678"), "");
  assert.equal(normalizeKenyanPhone(null), "");
});

test("formats shillings", () => {
  assert.equal(kes(15000), "KSh 15,000");
  assert.equal(kes(0), "KSh 0");
  assert.equal(kes(undefined), "KSh 0");
});

test("escapes HTML in receipt fields", () => {
  assert.equal(escapeHtml('<b onclick="x">&\'</b>'), "&lt;b onclick=&quot;x&quot;&gt;&amp;&#39;&lt;/b&gt;");
  assert.equal(escapeHtml(null), "");
});

test("decides paid vs partial", () => {
  assert.equal(settledStatus(15000, 15000), "paid");
  assert.equal(settledStatus(20000, 15000), "paid");
  assert.equal(settledStatus(5000, 15000), "partial");
  assert.equal(settledStatus("15000", "15000.00"), "paid");
});
