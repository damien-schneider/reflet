import { COMPLEXITY_LABELS } from "@reflet/backend/convex/feedback/property_values";
import type { RequestDetail } from "@/features/feedback/workspace/types";

export type Effort = Pick<RequestDetail, "complexity" | "timeEstimate">;

/** "Simple, about an hour". */
export const effortText = ({ complexity, timeEstimate }: Effort): string => {
  const parts = [complexity && COMPLEXITY_LABELS[complexity], timeEstimate];
  return parts.filter(Boolean).join(", ") || "Not estimated";
};
