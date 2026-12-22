import { ConvexError } from "convex/values";
import type { Doc } from "../_generated/dataModel";

/** Releases and milestones carry requests people can still open. */
export const requireLinkable = (feedback: Doc<"feedback">): void => {
  if (feedback.deletedAt) {
    throw new ConvexError("This request is in the trash. Restore it first.");
  }
  if (feedback.isMerged) {
    throw new ConvexError(
      "This request was merged into another one. Add that one instead."
    );
  }
};
