import { test } from "node:test";
import assert from "node:assert/strict";
import { VIP_LEVELS, isSupportedVipLevel, VIP_REFERENCE_REQUIREMENTS, vipLevelForRequirements } from "./vipLevels";

test("membership levels cover VIP 0 through VIP 10 exactly", () => {
  assert.deepEqual(VIP_LEVELS, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
});

test("levels outside VIP 0 through VIP 10 are rejected", () => {
  assert.equal(isSupportedVipLevel(0), true);
  assert.equal(isSupportedVipLevel(10), true);
  assert.equal(isSupportedVipLevel(-1), false);
  assert.equal(isSupportedVipLevel(11), false);
  assert.equal(isSupportedVipLevel(1.5), false);
});

const vip1 = [{ level: 1, members: 20, deposit: 200000 }];

test("VIP 1 requires 200000 personal deposit even with twenty qualified members", () => {
  assert.equal(vipLevelForRequirements(20, 0, vip1), 0);
  assert.equal(vipLevelForRequirements(20, 199999, vip1), 0);
  assert.equal(vipLevelForRequirements(20, 200000, vip1), 1);
});

test("personal deposit alone cannot replace twenty qualified members", () => {
  assert.equal(vipLevelForRequirements(19, 200000, vip1), 0);
  assert.equal(vipLevelForRequirements(0, 10000000, vip1), 0);
});

test("VIP decreases when qualified members drop from twenty to eighteen", () => {
  assert.equal(vipLevelForRequirements(20, 200000, vip1), 1);
  assert.equal(vipLevelForRequirements(18, 200000, vip1), 0);
});

test("BWOO reference supports all ten tiers and both thresholds", () => {
  for (const tier of VIP_REFERENCE_REQUIREMENTS) {
    assert.equal(vipLevelForRequirements(tier.members, tier.deposit, [tier]), tier.level);
    assert.equal(vipLevelForRequirements(tier.members - 1, tier.deposit, [tier]), 0);
    assert.equal(vipLevelForRequirements(tier.members, tier.deposit - 1, [tier]), 0);
  }
});
