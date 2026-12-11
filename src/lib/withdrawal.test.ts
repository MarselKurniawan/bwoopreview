import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { getWithdrawalQuote, isWithdrawalTierValid } from "./withdrawal";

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

  test("WD Rp200.001 moves to the 8% tier", () => {
    const quote = getWithdrawalQuote(200_001);
    assert.equal(quote.tier, "large");
    assert.equal(quote.taxRate, 0.08);
    assert.equal(quote.taxFee, 16_000);
    assert.equal(quote.netAmount, 184_001);
  });

  test("WD Rp250.000 uses 8% tax and pays Rp230.000", () => {
    const quote = getWithdrawalQuote(250_000);
    assert.equal(quote.taxFee, 20_000);
    assert.equal(quote.netAmount, 230_000);
  });
});


describe("user-selected withdrawal tier", () => {
  test("a tier must be selected before withdrawal", () => { assert.equal(isWithdrawalTierValid(50_000, null), false); });
  test("12% choice accepts Rp50.000–Rp200.000 only", () => {
    assert.equal(isWithdrawalTierValid(50_000, "regular"), true);
    assert.equal(isWithdrawalTierValid(200_000, "regular"), true);
    assert.equal(isWithdrawalTierValid(200_001, "regular"), false);
    assert.equal(isWithdrawalTierValid(49_999, "regular"), false);
    assert.equal(getWithdrawalQuote(50_000, "regular").netAmount, 44_000);
  });
  test("8% choice accepts amounts above Rp200.000 only", () => {
    assert.equal(isWithdrawalTierValid(200_000, "large"), false);
    assert.equal(isWithdrawalTierValid(200_001, "large"), true);
    assert.equal(getWithdrawalQuote(250_000, "large").netAmount, 230_000);
  });
});
