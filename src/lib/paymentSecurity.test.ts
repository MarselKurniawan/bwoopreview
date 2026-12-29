import { test } from "node:test";
import assert from "node:assert/strict";
import { matchesMitepayTransaction } from "../../supabase/functions/_shared/paymentVerification";
import { generatePasswordResetOtp } from "../../supabase/functions/_shared/passwordReset";
const tx = { type: "recharge", payment_method: "MITEPAY_QRIS", payment_reference: "BWOO-ONE", payment_metadata: { reference: "PROVIDER-ONE" } };
test("a paid invoice cannot confirm a different member payment", () => {
 assert.equal(matchesMitepayTransaction(tx, { merchant_reference: "BWOO-TWO", reference: "PROVIDER-ONE", amount: 50000 }), false);
 assert.equal(matchesMitepayTransaction(tx, { merchant_reference: "BWOO-ONE", reference: "PROVIDER-TWO", amount: 50000 }), false);
 assert.equal(matchesMitepayTransaction(tx, { merchant_reference: "BWOO-ONE", reference: "PROVIDER-ONE" }), true);
});
test("a non-payment transaction cannot be checked as a deposit", () => {
 assert.equal(matchesMitepayTransaction({ ...tx, type: "withdraw" }, { merchant_reference: "BWOO-ONE", reference: "PROVIDER-ONE" }), false);
});
test("reset OTP generation uses cryptographic randomness, not Math.random", () => {
 const old = Math.random;
 Math.random = () => { throw new Error("Insecure random source"); };
 try { for (let i=0;i<1000;i++) assert.match(generatePasswordResetOtp(), /^[1-9][0-9]{5}$/); } finally { Math.random=old; }
});
