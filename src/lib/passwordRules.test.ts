import { test } from "node:test";
import assert from "node:assert/strict";
import { accountPasswordSchema } from "./passwordRules";

test("six digits alone are accepted, including repeated digits and leading zeroes", () => {
  for (const value of ["123456", "000000", "111111", "012345"]) {
    assert.equal(accountPasswordSchema.safeParse(value).success, true);
  }
});
test("letters, symbols and passwords longer than twenty characters are accepted", () => {
  for (const value of ["abcdef", "a!2@b#", "a".repeat(25)]) {
    assert.equal(accountPasswordSchema.safeParse(value).success, true);
  }
});
test("fewer than six characters are rejected", () => {
  for (const value of ["", "12345", "abcde"]) {
    assert.equal(accountPasswordSchema.safeParse(value).success, false);
  }
});