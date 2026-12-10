export const WITHDRAWAL_MINIMUM = 50_000;
export const WITHDRAWAL_REGULAR_LIMIT = 200_000;

export type WithdrawalTier = "regular" | "large";

export interface WithdrawalQuote {
  grossAmount: number;
  netAmount: number;
  taxFee: number;
  taxRate: number;
  tier: WithdrawalTier;
}

export const getWithdrawalTier = (amount: number): WithdrawalTier =>
  amount > WITHDRAWAL_REGULAR_LIMIT ? "large" : "regular";

export const getWithdrawalQuote = (amount: number): WithdrawalQuote => {
  const grossAmount = Number.isFinite(amount) ? Math.max(0, Math.floor(amount)) : 0;
  const tier = getWithdrawalTier(grossAmount);
  const taxRate = tier === "large" ? 0.08 : 0.12;
  const taxFee = Math.floor(grossAmount * taxRate);

  return {
    grossAmount,
    taxFee,
    taxRate,
    tier,
    netAmount: grossAmount - taxFee,
  };
};
