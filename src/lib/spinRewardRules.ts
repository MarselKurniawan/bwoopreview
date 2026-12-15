import type { Transaction } from "@/lib/database";

export type PhysicalClaimState = "pending" | "claimed" | "recorded";

export interface SpinRewardDetails {
  isPhysical: boolean;
  label: string;
  imageUrl: string | null;
  claimState: PhysicalClaimState | null;
}

type SpinTransaction = Pick<Transaction, "amount" | "status" | "description" | "payment_metadata">;

const metadataOf = (transaction: SpinTransaction): Record<string, unknown> => {
  const metadata = transaction.payment_metadata;
  return metadata && typeof metadata === "object" && !Array.isArray(metadata)
    ? metadata as Record<string, unknown>
    : {};
};

/** Physical prizes never carry a balance value; balance prizes must have a positive value. */
export const normalizeSpinRewardAmount = (isPhysical: boolean, amount: number): number =>
  isPhysical ? 0 : Math.max(0, Number.isFinite(amount) ? amount : 0);

export const isValidSpinRewardAmount = (isPhysical: boolean, amount: number): boolean =>
  isPhysical || (Number.isFinite(amount) && amount > 0);

export const getSpinRewardDetails = (transaction: SpinTransaction): SpinRewardDetails => {
  const metadata = metadataOf(transaction);
  const rewardType = typeof metadata.reward_type === "string" ? metadata.reward_type : null;
  const isPhysical = rewardType === "physical" || (!rewardType && Number(transaction.amount) === 0);
  const rawClaimState = typeof metadata.claim_status === "string" ? metadata.claim_status : null;
  const claimState: PhysicalClaimState | null = !isPhysical
    ? null
    : rawClaimState === "claimed"
      ? "claimed"
      : rawClaimState === "pending" || transaction.status === "pending"
        ? "pending"
        : "recorded";

  return {
    isPhysical,
    label: typeof metadata.reward_label === "string" && metadata.reward_label.trim()
      ? metadata.reward_label
      : isPhysical ? "Hadiah fisik" : "Hadiah saldo",
    imageUrl: typeof metadata.image_url === "string" && metadata.image_url ? metadata.image_url : null,
    claimState,
  };
};
