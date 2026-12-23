import { ConvexError, v } from "convex/values";
import { internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import { internalMutation, mutation } from "../_generated/server";
import { consumeAiGenerationFor } from "../ai/usage_gate";
import { requireOrgAdmin } from "../shared/access";
import { requireRequestAdmin } from "./access/request";
import { partitionForTriage } from "./auto_tagging";
import { triageScopeValidator } from "./triage_scope";

const MAX_RETAINED_JOB_ERRORS = 20;

export const updateJobProgress = internalMutation({
  args: {
    errors: v.optional(
      v.array(
        v.object({
          error: v.string(),
          feedbackId: v.id("feedback"),
        })
      )
    ),
    failedItems: v.number(),
    jobId: v.id("autoTaggingJobs"),
    processedItems: v.number(),
    status: v.optional(
      v.union(
        v.literal("pending"),
        v.literal("processing"),
        v.literal("completed"),
        v.literal("failed")
      )
    ),
    successfulItems: v.number(),
    totalItems: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const job = await ctx.db.get(args.jobId);
    if (!job) {
      return null;
    }

    const updates: {
      processedItems: number;
      successfulItems: number;
      failedItems: number;
      totalItems?: number;
      status?: "pending" | "processing" | "completed" | "failed";
      errors?: { feedbackId: Id<"feedback">; error: string }[];
      completedAt?: number;
    } = {
      failedItems: args.failedItems,
      processedItems: args.processedItems,
      successfulItems: args.successfulItems,
      ...(args.totalItems === undefined ? {} : { totalItems: args.totalItems }),
    };

    if (args.status) {
      updates.status = args.status;
      if (args.status === "completed" || args.status === "failed") {
        updates.completedAt = Date.now();
      }
    }

    if (args.errors?.length) {
      updates.errors = [...job.errors, ...args.errors].slice(
        -MAX_RETAINED_JOB_ERRORS
      );
    }

    await ctx.db.patch(args.jobId, updates);
    return null;
  },
  returns: v.null(),
});

export const dismissJob = mutation({
  args: { jobId: v.id("autoTaggingJobs") },
  handler: async (ctx, args) => {
    const job = await ctx.db.get(args.jobId);
    if (!job) {
      return null;
    }
    await requireOrgAdmin(ctx, job.organizationId, "close this");
    await ctx.db.delete(args.jobId);
    return null;
  },
  returns: v.null(),
});

export const startBulkAutoTagging = mutation({
  args: {
    organizationId: v.id("organizations"),
    scope: triageScopeValidator,
  },
  handler: async (ctx, args) => {
    const { user } = await requireOrgAdmin(
      ctx,
      args.organizationId,
      "run triage"
    );
    await consumeAiGenerationFor(ctx, {
      organizationId: args.organizationId,
      userId: user._id,
    });

    const existingJobs = await ctx.db
      .query("autoTaggingJobs")
      .withIndex("by_organization", (q) =>
        q.eq("organizationId", args.organizationId)
      )
      .collect();

    const activeJob = existingJobs.find(
      (job) => job.status === "pending" || job.status === "processing"
    );

    if (activeJob) {
      throw new ConvexError("Triage is already running.");
    }

    const { live, untriaged } = await partitionForTriage(
      ctx,
      args.organizationId
    );
    const totalItems = (args.scope === "all" ? live : untriaged).length;
    if (totalItems === 0) {
      throw new ConvexError("Every request is triaged already.");
    }

    // The job row is the lock: inserting it here, in the same transaction as
    // the active-job check, stops a second click from starting a second run.
    const jobId = await ctx.db.insert("autoTaggingJobs", {
      errors: [],
      failedItems: 0,
      organizationId: args.organizationId,
      processedItems: 0,
      startedAt: Date.now(),
      status: "pending",
      successfulItems: 0,
      totalItems,
    });

    await ctx.scheduler.runAfter(
      0,
      internal.feedback.auto_tagging_actions.processBulkAutoTagging,
      { jobId, organizationId: args.organizationId, scope: args.scope }
    );

    return { started: true };
  },
  returns: v.object({ started: v.boolean() }),
});

export const recomputeFeedbackTriage = mutation({
  args: { feedbackId: v.id("feedback") },
  handler: async (ctx, args) => {
    await requireRequestAdmin(ctx, args.feedbackId, "triage a request again");

    await ctx.scheduler.runAfter(
      0,
      internal.feedback.auto_tagging_actions.processAutoTagging,
      { feedbackId: args.feedbackId }
    );

    return { started: true };
  },
  returns: v.object({ started: v.boolean() }),
});
