import type { Transaction } from "@/lib/database";

export type HistoryKind = "deposit" | "withdraw" | "earning";
export type EarningCategory = "profit" | "coupon" | "checkin" | "rabat" | "spin";
export type EarningFilter = "all" | EarningCategory;

const EARNING_TYPES: Record<EarningCategory, readonly string[]> = {
  profit: ["income"],
  coupon: ["coupon"],
  checkin: ["checkin"],
  rabat: ["rabat", "commission", "referral"],
  spin: ["spin", "spin_reward"],
};

export const earningCategoryOf = (type: string): EarningCategory | null => {
  const entry = Object.entries(EARNING_TYPES).find(([, types]) => types.includes(type));
  return (entry?.[0] as EarningCategory | undefined) ?? null;
};

export const transactionsForHistory = (
  transactions: Transaction[],
  kind: HistoryKind,
): Transaction[] => transactions.filter((transaction) => {
  if (kind === "deposit") return ["recharge", "deposit"].includes(transaction.type);
  if (kind === "withdraw") return ["withdraw", "withdrawal"].includes(transaction.type);
  return earningCategoryOf(transaction.type) !== null;
});

export const filterEarnings = (
  transactions: Transaction[],
  filter: EarningFilter,
): Transaction[] => transactions.filter((transaction) =>
  filter === "all" ? earningCategoryOf(transaction.type) !== null : earningCategoryOf(transaction.type) === filter,
);
