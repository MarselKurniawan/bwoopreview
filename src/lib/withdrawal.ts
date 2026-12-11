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

export const isWithdrawalTierValid = (amount: number, tier: WithdrawalTier | null): boolean =>
  Number.isFinite(amount) && amount >= WITHDRAWAL_MINIMUM && tier !== null && getWithdrawalTier(amount) === tier;

export const getWithdrawalQuote = (amount: number, selectedTier?: WithdrawalTier): WithdrawalQuote => {
  const grossAmount = Number.isFinite(amount) ? Math.max(0, Math.floor(amount)) : 0;
  const tier = selectedTier ?? getWithdrawalTier(grossAmount);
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
