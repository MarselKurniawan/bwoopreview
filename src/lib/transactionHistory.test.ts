import { test } from "node:test";
import assert from "node:assert/strict";
import type { Transaction } from "@/lib/database";
import { earningCategoryOf, filterEarnings, transactionsForHistory } from "@/lib/transactionHistory";

const tx = (type: string): Transaction => ({
  id: type,
  user_id: "member",
  type,
  amount: 1000,
  status: "success",
  description: type,
  created_at: "2026-12-17T00:00:00Z",
});

const rows = ["recharge", "withdraw", "income", "coupon", "checkin", "rabat", "spin_reward", "invest", "admin_credit"].map(tx);

test("Isi Ulang hanya memuat transaksi isi ulang", () => {
  assert.deepEqual(transactionsForHistory(rows, "deposit").map((row) => row.type), ["recharge"]);
});

test("Penarikan hanya memuat transaksi penarikan", () => {
  assert.deepEqual(transactionsForHistory(rows, "withdraw").map((row) => row.type), ["withdraw"]);
});

test("Pendapatan hanya memuat profit, kupon, check-in, rabat, dan roda putar", () => {
  assert.deepEqual(transactionsForHistory(rows, "earning").map((row) => row.type), [
    "income", "coupon", "checkin", "rabat", "spin_reward",
  ]);
  assert.deepEqual(filterEarnings(rows, "coupon").map((row) => row.type), ["coupon"]);
  assert.deepEqual(filterEarnings(rows, "spin").map((row) => row.type), ["spin_reward"]);
});

test("komisi dan referral lama tetap tergolong rabat", () => {
  assert.equal(earningCategoryOf("commission"), "rabat");
  assert.equal(earningCategoryOf("referral"), "rabat");
});
