export const VIP_MIN_LEVEL = 0;
export const VIP_MAX_LEVEL = 10;

export const VIP_LEVELS = Array.from(
  { length: VIP_MAX_LEVEL - VIP_MIN_LEVEL + 1 },
  (_, index) => VIP_MIN_LEVEL + index,
);

export const isSupportedVipLevel = (level: number): boolean =>
  Number.isInteger(level) && level >= VIP_MIN_LEVEL && level <= VIP_MAX_LEVEL;
