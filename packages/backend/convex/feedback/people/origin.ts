import type { Infer } from "convex/values";
import { v } from "convex/values";
import type { Doc } from "../../_generated/dataModel";
import { SYSTEM_ACTOR_ID } from "../../shared/actors";
import { cameFromWidget } from "./person";

/** Where a request was asked, in the words the team uses. */
export const requestOrigin = v.union(
  v.literal("api"),
  v.literal("github"),
  v.literal("portal"),
  v.literal("session"),
  v.literal("team"),
  v.literal("widget")
);

export type RequestOrigin = Infer<typeof requestOrigin>;

export function originOf(
  feedback: Pick<
    Doc<"feedback">,
    "addedBy" | "authorId" | "context" | "sessionProposalId" | "source"
  >,
  teamIds: ReadonlySet<string>
): RequestOrigin {
  if (feedback.sessionProposalId) {
    return "session";
  }
  if (feedback.authorId === SYSTEM_ACTOR_ID) {
    return "github";
  }
  if (cameFromWidget(feedback)) {
    return "widget";
  }
  const isFromTeam =
    feedback.addedBy !== undefined ||
    (feedback.authorId !== undefined && teamIds.has(feedback.authorId));
  if (isFromTeam) {
    return "team";
  }
  return feedback.source === "api" ? "api" : "portal";
}
