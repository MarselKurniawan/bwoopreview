import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizeCouponCode, generateCouponCode } from "./couponCode";
test("coupon codes accept letters only and normalize case", () => assert.equal(normalizeCouponCode("bwoo123 bonus!"), "BWOOBONUS"));
test("generated coupons contain eight letters and no numbers", () => { for (let i=0;i<30;i++) assert.match(generateCouponCode(), /^[A-Z]{8}$/); });
