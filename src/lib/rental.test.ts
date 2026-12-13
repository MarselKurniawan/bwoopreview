import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { getRentalDaysRemaining, RENTAL_DAY_MS } from "./rental";

describe("remaining product rental days", () => {
  const investment = { created_at: "2026-12-01T00:00:00.000Z", validity: 30 };
  const purchasedAt = new Date(investment.created_at).getTime();

  test("a new 30-day purchase starts with 30 days remaining", () => {
    assert.equal(getRentalDaysRemaining(investment, purchasedAt), 30);
  });

  test("12 days after purchase, an active rental shows 18 days remaining", () => {
    assert.equal(getRentalDaysRemaining(investment, purchasedAt + 12 * RENTAL_DAY_MS), 18);
  });

  test("a partial final day still counts as one day and expired rentals show zero", () => {
    assert.equal(getRentalDaysRemaining(investment, purchasedAt + 29 * RENTAL_DAY_MS + 60_000), 1);
    assert.equal(getRentalDaysRemaining(investment, purchasedAt + 31 * RENTAL_DAY_MS), 0);
  });
});
