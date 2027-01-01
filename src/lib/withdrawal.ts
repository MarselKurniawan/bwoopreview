export const WITHDRAWAL_MINIMUM = 50_000;
export const WITHDRAWAL_REGULAR_LIMIT = 200_000;
export const WITHDRAWAL_MEDIUM_LIMIT = 1_000_000;
export type WithdrawalTier = "regular" | "medium" | "large";
export interface WithdrawalQuote { grossAmount: number; netAmount: number; taxFee: number; taxRate: number; tier: WithdrawalTier; }
export const getWithdrawalTier = (amount: number): WithdrawalTier => amount > WITHDRAWAL_MEDIUM_LIMIT ? "large" : amount > WITHDRAWAL_REGULAR_LIMIT ? "medium" : "regular";
export const getWithdrawalQuote = (amount: number): WithdrawalQuote => {
  const grossAmount = Number.isFinite(amount) ? Math.max(0, Math.floor(amount)) : 0;
  const tier = getWithdrawalTier(grossAmount);
  const taxRate = tier === "large" ? 0.08 : tier === "medium" ? 0.10 : 0.12;
  const taxFee = Math.floor(grossAmount * taxRate);
  return { grossAmount, taxFee, taxRate, tier, netAmount: grossAmount - taxFee };
};
/** Reads an amount typed by a member: "67.765", "Rp 67,765" and "67765" all mean 67765. */
export const parseWithdrawalAmount = (typed: string): number => {
  const digits = typed.replace(/\D/g, "").replace(/^0+/, "").slice(0, 15);
  return digits ? Number(digits) : 0;
};
export const formatWithdrawalAmount = (amount: number): string => amount > 0 ? amount.toLocaleString("id-ID") : "";
