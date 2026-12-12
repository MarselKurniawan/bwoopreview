import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { isProductOnPromotion } from "./ProductCard";

describe("promotional product eligibility", () => {
  const regular = { promo_price: null, promo_daily_income: null, promo_validity: null };
  test("regular products are not promotional", () => {
    assert.equal(isProductOnPromotion(regular), false);
  });
  test("a stored price, income or duration promotion identifies a promotional product", () => {
    for (const field of ["promo_price", "promo_daily_income", "promo_validity"]) {
      assert.equal(isProductOnPromotion({ ...regular, [field]: 100 }), true);
    }
  });
});