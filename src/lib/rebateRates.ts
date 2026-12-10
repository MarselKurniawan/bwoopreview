// Daily rebate policy shared by the team screens: percent of a downline's claimed profit.
export const REBATE_RATES = { A: 8, B: 2, C: 1 } as const;
export type RebateLevel = keyof typeof REBATE_RATES;

export function computeRebate(level: RebateLevel, profit: number): number {
  return Math.floor(profit * (REBATE_RATES[level] / 100));
}
