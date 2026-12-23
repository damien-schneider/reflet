import { v } from "convex/values";
import { feedbackStatus } from "../shared/validators";

/** A request in the answer for a release or a milestone. */
export const linkedRequest = v.object({
  id: v.id("feedback"),
  status: feedbackStatus,
  title: v.string(),
  voteCount: v.number(),
});
