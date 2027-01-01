import { test } from "node:test";
import assert from "node:assert/strict";
import { getWithdrawalQuote, parseWithdrawalAmount } from "./withdrawal";
test("Rp50.000–Rp200.000 automatically pays 12% tax", () => {
  assert.equal(getWithdrawalQuote(50_000).netAmount, 44_000);
  assert.equal(getWithdrawalQuote(200_000).taxRate, .12);
  assert.equal(getWithdrawalQuote(200_000).netAmount, 176_000);
});
test("above Rp200.000 through Rp1.000.000 automatically pays 10%", () => {
  assert.equal(getWithdrawalQuote(200_001).taxRate, .10);
  assert.equal(getWithdrawalQuote(250_000).netAmount, 225_000);
  assert.equal(getWithdrawalQuote(1_000_000).netAmount, 900_000);
});
test("above Rp1.000.000 automatically pays 8%", () => {
  assert.equal(getWithdrawalQuote(1_000_001).taxRate, .08);
  assert.equal(getWithdrawalQuote(1_250_000).netAmount, 1_150_000);
});
test("typed amounts with dots, commas, spaces or Rp read as whole rupiah", () => {
  assert.equal(parseWithdrawalAmount("67.765"), 67_765);
  assert.equal(parseWithdrawalAmount("Rp 67,765"), 67_765);
  assert.equal(parseWithdrawalAmount("67765"), 67_765);
  assert.equal(parseWithdrawalAmount("1.250.000"), 1_250_000);
  assert.equal(parseWithdrawalAmount(""), 0);
  assert.equal(parseWithdrawalAmount("abc"), 0);
});
