export type CardVisibility = "public" | "team_only" | "waiting_approval";

export function cardVisibility({
  isApproved,
  isInternal,
}: {
  isApproved: boolean;
  isInternal?: boolean;
}): CardVisibility {
  if (isInternal) {
    return "team_only";
  }
  return isApproved ? "public" : "waiting_approval";
}
