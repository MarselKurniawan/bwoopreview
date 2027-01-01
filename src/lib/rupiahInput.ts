/** Reads a rupiah amount as typed: "67.765", "Rp 67,765" and "67765" all mean 67765. */
export const parseRupiahInput = (typed: string | number | null | undefined): number => {
  const digits = String(typed ?? "").replace(/\D/g, "").replace(/^0+/, "").slice(0, 15);
  return digits ? Number(digits) : 0;
};
/** Shows an amount with thousands dots while it is being typed; empty for zero. */
export const formatRupiahInput = (amount: string | number | null | undefined): string => {
  const value = parseRupiahInput(amount);
  return value > 0 ? value.toLocaleString("id-ID") : "";
};
/** Digits-only text to keep in form state. */
export const rupiahDigits = (typed: string): string => String(parseRupiahInput(typed) || "");
