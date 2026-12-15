import { test } from "node:test";
import assert from "node:assert/strict";
import { getSpinRewardDetails, isValidSpinRewardAmount, normalizeSpinRewardAmount } from "./spinRewardRules";

test("physical prizes always have zero balance value", () => {
  assert.equal(normalizeSpinRewardAmount(true, 50000), 0);
});

test("balance prizes require a positive amount", () => {
  assert.equal(isValidSpinRewardAmount(false, 0), false);
  assert.equal(isValidSpinRewardAmount(false, 5000), true);
  assert.equal(normalizeSpinRewardAmount(false, 5000), 5000);
});

test("a new physical result stays pending until admin marks it claimed", () => {
  const base = { amount: 0, description: "Hadiah fisik: Headset", payment_metadata: { reward_type: "physical", reward_label: "Headset", claim_status: "pending" } };
  assert.equal(getSpinRewardDetails({ ...base, status: "pending" }).claimState, "pending");
  assert.equal(getSpinRewardDetails({ ...base, status: "success", payment_metadata: { ...base.payment_metadata, claim_status: "claimed" } }).claimState, "claimed");
});

test("a balance result is credited and never becomes a physical claim", () => {
  const details = getSpinRewardDetails({ amount: 5000, status: "success", description: "Hadiah saldo", payment_metadata: { reward_type: "balance", claim_status: "credited" } });
  assert.equal(details.isPhysical, false);
  assert.equal(details.claimState, null);
});
