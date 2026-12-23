import { v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { internalQuery, query } from "../_generated/server";
import { organizationTables } from "../organizations/tableFields";
import { requireOrgMember } from "../shared/access";
import { storedRow } from "../shared/stored_row";
import { feedbackTables } from "./tableFields";
import { triageScopeValidator } from "./triage_scope";

export const partitionForTriage = async (
  ctx: QueryCtx,
  organizationId: Id<"organizations">
) => {
  const feedbackItems = await ctx.db
    .query("feedback")
    .withIndex("by_organization", (q) => q.eq("organizationId", organizationId))
    .collect();

  const live: Doc<"feedback">[] = [];
  const untriaged: Doc<"feedback">[] = [];

  for (const feedback of feedbackItems) {
    if (feedback.deletedAt || feedback.isMerged) {
      continue;
    }

    live.push(feedback);

    if (feedback.aiUsefulnessGeneratedAt) {
      continue;
    }

    untriaged.push(feedback);
  }

  return { live, untriaged };
};

export const getTriageCounts = query({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    await requireOrgMember(ctx, args.organizationId);

    const { live, untriaged } = await partitionForTriage(
      ctx,
      args.organizationId
    );

    return { all: live.length, untriaged: untriaged.length };
  },
  returns: v.object({ all: v.number(), untriaged: v.number() }),
});

export const getActiveJob = query({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    await requireOrgMember(ctx, args.organizationId);

    const jobs = await ctx.db
      .query("autoTaggingJobs")
      .withIndex("by_organization", (q) =>
        q.eq("organizationId", args.organizationId)
      )
      .collect();

    if (jobs.length === 0) {
      return null;
    }

    const sortedJobs = jobs.sort((a, b) => b.startedAt - a.startedAt);
    const mostRecentJob = sortedJobs[0];

    if (!mostRecentJob) {
      return null;
    }

    if (
      mostRecentJob.status === "pending" ||
      mostRecentJob.status === "processing"
    ) {
      return mostRecentJob;
    }

    const tenSecondsAgo = Date.now() - 10_000;
    if (
      mostRecentJob.completedAt &&
      mostRecentJob.completedAt > tenSecondsAgo
    ) {
      return mostRecentJob;
    }

    return null;
  },
  returns: v.union(
    storedRow("autoTaggingJobs", feedbackTables.autoTaggingJobs),
    v.null()
  ),
});

export const getFeedbackForAutoTagging = internalQuery({
  args: { feedbackId: v.id("feedback") },
  handler: async (ctx, args) => {
    const feedback = await ctx.db.get(args.feedbackId);
    if (!feedback || feedback.deletedAt || feedback.isMerged) {
      return null;
    }

    const tags = await ctx.db
      .query("tags")
      .withIndex("by_organization", (q) =>
        q.eq("organizationId", feedback.organizationId)
      )
      .collect();

    return {
      feedback,
      tags,
    };
  },
  returns: v.union(
    v.object({
      feedback: storedRow("feedback", feedbackTables.feedback),
      tags: v.array(storedRow("tags", organizationTables.tags)),
    }),
    v.null()
  ),
});

export const getFeedbackIdsForTriage = internalQuery({
  args: {
    organizationId: v.id("organizations"),
    scope: triageScopeValidator,
  },
  handler: async (ctx, args): Promise<Id<"feedback">[]> => {
    const { live, untriaged } = await partitionForTriage(
      ctx,
      args.organizationId
    );

    const targets = args.scope === "all" ? live : untriaged;

    return targets.map((feedback) => feedback._id);
  },
  returns: v.array(v.id("feedback")),
});
