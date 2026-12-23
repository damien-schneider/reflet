import { ConvexError, v } from "convex/values";
import { mutation } from "../_generated/server";
import { authComponent } from "../auth/auth";
import { requireAuthUser } from "../shared/access";
import { MAX_EMAIL_LENGTH } from "../shared/constants";
import { getOrgMembership, isOrgAdmin } from "../shared/membership";
import { validateInputLength } from "../shared/validators";
import { requireOurFiles } from "../uploads/public_files";
import { requireRequest, requireRequestAdmin } from "./access/request";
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
      throw new ConvexError(
        "This board isn’t public. Ask the team behind it for access."
      );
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
    const { feedback } = await requireRequestAdmin(
      ctx,
      args.id,
      "pin requests"
    );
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
    const feedback = await requireRequest(ctx, args.id);
    const membership = await getOrgMembership(
      ctx,
      feedback.organizationId,
      user._id
    );
    const isAuthor = feedback.authorId === user._id;
    if (!(isOrgAdmin(membership?.role) || isAuthor)) {
      throw new ConvexError(
        "Only its author or an admin can delete this request."
      );
    }
    if (!membership) {
      await requireStillTheirs(ctx, feedback, "removed");
    }
    if (feedback.deletedAt) {
      throw new ConvexError("This request is already in the trash.");
    }

    await archiveFeedback(ctx, args.id);

    return true;
  },
  returns: v.boolean(),
});

export const restore = mutation({
  args: { id: v.id("feedback") },
  handler: async (ctx, args) => {
    const { feedback } = await requireRequestAdmin(
      ctx,
      args.id,
      "restore requests"
    );
    if (!feedback.deletedAt) {
      throw new ConvexError("This request isn’t in the trash anymore.");
    }
    await restoreFromArchive(ctx, args.id);

    return true;
  },
  returns: v.boolean(),
});
