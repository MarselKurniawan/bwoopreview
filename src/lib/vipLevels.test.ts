import { test } from "node:test";
import assert from "node:assert/strict";
import { VIP_LEVELS, isSupportedVipLevel } from "./vipLevels";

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
