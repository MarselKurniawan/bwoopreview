export const VIP_MIN_LEVEL = 0;
export const VIP_MAX_LEVEL = 10;

export const VIP_LEVELS = Array.from(
  { length: VIP_MAX_LEVEL - VIP_MIN_LEVEL + 1 },
  (_, index) => VIP_MIN_LEVEL + index,
);

export const isSupportedVipLevel = (level: number): boolean =>
  Number.isInteger(level) && level >= VIP_MIN_LEVEL && level <= VIP_MAX_LEVEL;

export interface VipRequirement {
  level: number;
  members: number;
  deposit: number;
}

// Reference values supplied by BWOO; stored admin settings take precedence.
export const VIP_REFERENCE_REQUIREMENTS: VipRequirement[] = [
  { level: 1, members: 20, deposit: 200000 },
  { level: 2, members: 80, deposit: 500000 },
  { level: 3, members: 150, deposit: 1000000 },
  { level: 4, members: 250, deposit: 1700000 },
  { level: 5, members: 400, deposit: 2400000 },
  { level: 6, members: 650, deposit: 3000000 },
  { level: 7, members: 900, deposit: 4500000 },
  { level: 8, members: 1300, deposit: 6000000 },
  { level: 9, members: 2000, deposit: 8000000 },
  { level: 10, members: 2500, deposit: 10000000 },
];

export const vipLevelForRequirements = (
  activeMembers: number,
  personalDeposit: number,
  requirements: readonly VipRequirement[],
): number => requirements.reduce((level, tier) => {
  if (!isSupportedVipLevel(tier.level) || (tier.members <= 0 && tier.deposit <= 0)) return level;
  return activeMembers >= tier.members && personalDeposit >= tier.deposit
    ? Math.max(level, tier.level)
    : level;
}, 0);
