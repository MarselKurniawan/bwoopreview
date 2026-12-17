export const REFERRAL_MIN_PURCHASE = 120000;

export const isValidTicketQuantity = (quantity: number): boolean =>
  Number.isInteger(quantity) && quantity >= 1 && quantity <= 1000;

export const isQualifiedReferralPurchase = (amount: number, status: string): boolean =>
  Number.isFinite(amount) && amount >= REFERRAL_MIN_PURCHASE &&
  ['success', 'approved', 'completed'].includes(status);
