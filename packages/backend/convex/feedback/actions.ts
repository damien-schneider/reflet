import { v } from "convex/values";
import { mutation } from "../_generated/server";
import { authComponent } from "../auth/auth";
import { requireAuthUser } from "../shared/access";
import { MAX_EMAIL_LENGTH } from "../shared/constants";
import { getOrgMembership, isOrgAdmin } from "../shared/membership";
import { validateInputLength } from "../shared/validators";
import { requireOurFiles } from "../uploads/public_files";
import { scheduleAfterCreate } from "./after_create";
import { archiveFeedback, restoreFromArchive } from "./archive_feedback";
import { requireStillTheirs } from "./creation/author_change";
import { statusFieldsFor } from "./status_target";
import {
  enforceOutsiderLimits,
  validateFeedbackSubmission,
} from "./submission_limits";
import { startingVotes } from "./voting/vote_counts";

export const createPublicOrg = mutation({
  args: {
    attachments: v.optional(v.array(v.string())),
    description: v.optional(v.string()),
    email: v.optional(v.string()),
    organizationId: v.id("organizations"),
    title: v.string(),
  },
  handler: async (ctx, args) => {
    const org = await ctx.db.get(args.organizationId);
    if (!org?.isPublic) {
      throw new Error("Workspace not found or not public");
    }
    validateFeedbackSubmission(args);
    validateInputLength(args.email, MAX_EMAIL_LENGTH, "Email");
    await requireOurFiles(ctx, args.attachments);
    const user = await authComponent.safeGetAuthUser(ctx);
    await enforceOutsiderLimits(ctx, org._id, user?._id);

    const now = Date.now();

    const isApproved = false;
    const feedbackId = await ctx.db.insert("feedback", {
      attachments: args.attachments,
      authorId: user?._id || `anonymous:${args.email || "unknown"}`,
      commentCount: 0,
      createdAt: now,
      description: args.description || "",
      isApproved,
      isPinned: false,
      organizationId: args.organizationId,
      ...(await statusFieldsFor(ctx, {
        organizationId: args.organizationId,
        status: org.feedbackSettings?.defaultStatus ?? "open",
      })),
      source: "web",
      ...startingVotes(0),
      title: args.title,
      updatedAt: now,
    });

    await scheduleAfterCreate(ctx, feedbackId, {
      aiEnrichment: true,
      autoTagging: true,
    });

    return feedbackId;
  },
  returns: v.id("feedback"),
});

export const togglePin = mutation({
  args: { id: v.id("feedback") },
  handler: async (ctx, args) => {
    const user = await requireAuthUser(ctx);

    const feedback = await ctx.db.get(args.id);
    if (!feedback) {
      throw new Error("Feedback not found");
    }

    const membership = await ctx.db
      .query("organizationMembers")
      .withIndex("by_org_user", (q) =>
        q.eq("organizationId", feedback.organizationId).eq("userId", user._id)
      )
      .unique();

    if (!membership || membership.role === "member") {
      throw new Error("Only admins can pin/unpin feedback");
    }

    await ctx.db.patch(args.id, {
      isPinned: !feedback.isPinned,
      updatedAt: Date.now(),
    });

    return args.id;
  },
  returns: v.id("feedback"),
});

/**
 * Moves a request to the trash: any as an admin, your own as its author. An
 * author outside the team can while nobody else has voted or answered.
 */
export const remove = mutation({
  args: { id: v.id("feedback") },
  handler: async (ctx, args) => {
    const user = await requireAuthUser(ctx);

    const feedback = await ctx.db.get(args.id);
    if (!feedback) {
      throw new Error("Feedback not found");
    }

    const membership = await getOrgMembership(
      ctx,
      feedback.organizationId,
      user._id
    );
    const isAuthor = feedback.authorId === user._id;
    if (!(isOrgAdmin(membership?.role) || isAuthor)) {
      throw new Error("You don’t have permission to delete this feedback");
    }
    if (!membership) {
      await requireStillTheirs(ctx, feedback, "removed");
    }
    if (feedback.deletedAt) {
      throw new Error("Feedback is already deleted");
    }

    await archiveFeedback(ctx, args.id);

    return true;
  },
  returns: v.boolean(),
});

export const restore = mutation({
  args: { id: v.id("feedback") },
  handler: async (ctx, args) => {
    const user = await requireAuthUser(ctx);

    const feedback = await ctx.db.get(args.id);
    if (!feedback) {
      throw new Error("Feedback not found");
    }

    if (!feedback.deletedAt) {
      throw new Error("Feedback is not deleted");
    }

    const membership = await ctx.db
      .query("organizationMembers")
      .withIndex("by_org_user", (q) =>
        q.eq("organizationId", feedback.organizationId).eq("userId", user._id)
      )
      .unique();

    if (
      !membership ||
      (membership.role !== "admin" && membership.role !== "owner")
    ) {
      throw new Error("Only admins can restore feedback");
    }

    await restoreFromArchive(ctx, args.id);

    return true;
  },
  returns: v.boolean(),
});
