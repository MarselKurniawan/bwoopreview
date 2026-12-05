import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { getWithdrawalQuote } from "./withdrawal";

describe("withdrawal tax rules", () => {
  test("WD Rp50.000 uses 12% tax and pays Rp44.000", () => {
    const quote = getWithdrawalQuote(50_000);
    assert.equal(quote.taxRate, 0.12);
    assert.equal(quote.taxFee, 6_000);
    assert.equal(quote.netAmount, 44_000);
  });

  test("WD Rp200.000 stays in the 12% tier", () => {
    const quote = getWithdrawalQuote(200_000);
    assert.equal(quote.tier, "regular");
    assert.equal(quote.taxFee, 24_000);
    assert.equal(quote.netAmount, 176_000);
  });

  test("WD Rp200.001 moves to the 10% tier", () => {
    const quote = getWithdrawalQuote(200_001);
    assert.equal(quote.tier, "large");
    assert.equal(quote.taxRate, 0.1);
    assert.equal(quote.taxFee, 20_000);
    assert.equal(quote.netAmount, 180_001);
  });

  test("WD Rp250.000 uses 10% tax and pays Rp225.000", () => {
    const quote = getWithdrawalQuote(250_000);
    assert.equal(quote.taxFee, 25_000);
    assert.equal(quote.netAmount, 225_000);
  });
});
