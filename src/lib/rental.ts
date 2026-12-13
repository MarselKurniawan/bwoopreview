import type { Investment } from "./database";

export const RENTAL_DAY_MS = 24 * 60 * 60 * 1000;

export const getRentalDaysRemaining = (
  investment: Pick<Investment, "created_at" | "validity">,
  now = Date.now(),
): number => {
  const startedAt = new Date(investment.created_at).getTime();
  if (!Number.isFinite(startedAt) || investment.validity <= 0) return 0;
  const endsAt = startedAt + investment.validity * RENTAL_DAY_MS;
  return Math.max(0, Math.ceil((endsAt - now) / RENTAL_DAY_MS));
};
