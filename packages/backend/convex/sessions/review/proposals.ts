import { v } from "convex/values";
import type { Doc, Id } from "../../_generated/dataModel";
import type { MutationCtx } from "../../_generated/server";
import { internalMutation } from "../../_generated/server";
import type { SessionActor } from "../access";
import {
  loadSessionChild,
  sessionActorValidator,
  sessionConflict,
  sessionNotFound,
} from "../access";
import { dropMergeSuggestionsTo } from "../ai/analysis_apply";
import { requestRefinement } from "../ai/analysis_request";
import { REVISION_CONFLICT } from "../constants";
import { contributionsToIntention } from "../intentions/contributions";
import { detachContribution, forgetIntention } from "../intentions/lifecycle";
import { proposalDecisionValidator } from "../validators";
import { loadProposalView } from "../views/detail";
import { proposalView } from "../views/session_views";

export function loadOwnProposal(
  ctx: MutationCtx,
  options: { actor: SessionActor; proposalId: string }
): Promise<{ child: Doc<"sessionProposals">; session: Doc<"sessions"> }> {
  return loadSessionChild(ctx, {
    access: "write",
    actor: options.actor,
    id: options.proposalId,
    table: "sessionProposals",
  });
}

function requireRevision(
  proposal: Doc<"sessionProposals">,
  expectedRevision: number
): void {
  if (proposal.revision !== expectedRevision) {
    throw sessionConflict(REVISION_CONFLICT);
  }
}

export const decide = internalMutation({
  args: {
    actor: sessionActorValidator,
    decision: proposalDecisionValidator,
    proposalId: v.string(),
  },
  handler: async (ctx, args) => {
    const { child: proposal } = await loadOwnProposal(ctx, args);
    if (proposal.decision !== args.decision) {
      const now = Date.now();
      await ctx.db.patch(proposal._id, {
        decision: args.decision,
        humanTouchedAt: now,
        updatedAt: now,
      });
    }
    return await loadProposalView(ctx, {
      proposalId: proposal._id,
      viewer: args.actor,
    });
  },
  returns: v.object({ proposal: proposalView }),
});

export const edit = internalMutation({
  args: {
    actor: sessionActorValidator,
    expectedRevision: v.number(),
    need: v.optional(v.string()),
    observed: v.optional(v.string()),
    proposalId: v.string(),
    response: v.optional(v.union(v.string(), v.null())),
    setAside: v.optional(v.array(v.string())),
    unknowns: v.optional(v.array(v.string())),
  },
  handler: async (ctx, args) => {
    const { child: proposal } = await loadOwnProposal(ctx, args);
    requireRevision(proposal, args.expectedRevision);
    const now = Date.now();
    const needChanged = args.need !== undefined && args.need !== proposal.need;
    await ctx.db.patch(proposal._id, {
      callout: needChanged ? undefined : proposal.callout,
      formulation: needChanged ? "human" : proposal.formulation,
      humanTouchedAt: now,
      need: args.need ?? proposal.need,
      needsReview: false,
      observed: args.observed ?? proposal.observed,
      response:
        args.response === undefined
          ? proposal.response
          : (args.response ?? undefined),
      revision: proposal.revision + 1,
      setAside: args.setAside ?? proposal.setAside,
      unknowns: args.unknowns ?? proposal.unknowns,
      updatedAt: now,
    });
    return await loadProposalView(ctx, {
      proposalId: proposal._id,
      viewer: args.actor,
    });
  },
  returns: v.object({ proposal: proposalView }),
});

export const clarify = internalMutation({
  args: {
    actor: sessionActorValidator,
    expectedRevision: v.number(),
    proposalId: v.string(),
    text: v.string(),
  },
  handler: async (ctx, args) => {
    const { child: proposal } = await loadOwnProposal(ctx, args);
    requireRevision(proposal, args.expectedRevision);
    await requestRefinement(ctx, { proposal, text: args.text });
    return await loadProposalView(ctx, {
      proposalId: proposal._id,
      viewer: args.actor,
    });
  },
  returns: v.object({ proposal: proposalView }),
});

async function requireVerifiedIn(
  ctx: MutationCtx,
  options: { proposal: Doc<"sessionProposals">; sessionId: string }
): Promise<Id<"sessions">> {
  const { proposal } = options;
  if (options.sessionId === proposal.sessionId) {
    return proposal.sessionId;
  }
  const contribution = (await contributionsToIntention(ctx, proposal._id)).find(
    (item) =>
      item.sessionId === options.sessionId && item.detachedAt === undefined
  );
  if (!contribution) {
    throw sessionNotFound();
  }
  return contribution.sessionId;
}

export const verify = internalMutation({
  args: {
    actor: sessionActorValidator,
    note: v.optional(v.string()),
    proposalId: v.string(),
    sessionId: v.optional(v.string()),
    status: v.union(v.literal("works"), v.literal("needs_work")),
  },
  handler: async (ctx, args) => {
    const { child: proposal } = await loadOwnProposal(ctx, args);
    const sessionId =
      args.sessionId === undefined
        ? undefined
        : await requireVerifiedIn(ctx, {
            proposal,
            sessionId: args.sessionId,
          });
    const now = Date.now();
    await ctx.db.patch(proposal._id, {
      humanTouchedAt: now,
      updatedAt: now,
      verification: {
        at: now,
        note: args.note,
        sessionId,
        status: args.status,
      },
    });
    return await loadProposalView(ctx, {
      proposalId: proposal._id,
      viewer: args.actor,
    });
  },
  returns: v.object({ proposal: proposalView }),
});

async function deleteHandoffsCiting(
  ctx: MutationCtx,
  proposal: Doc<"sessionProposals">
): Promise<void> {
  const handoffs = await ctx.db
    .query("sessionHandoffs")
    .withIndex("by_session", (q) => q.eq("sessionId", proposal.sessionId))
    .collect();
  for (const handoff of handoffs) {
    if (
      handoff.proposals.some(({ proposalId }) => proposalId === proposal._id)
    ) {
      await ctx.db.delete(handoff._id);
    }
  }
}

export const remove = internalMutation({
  args: { actor: sessionActorValidator, proposalId: v.string() },
  handler: async (ctx, args) => {
    const { child: proposal } = await loadOwnProposal(ctx, args);
    const siblings = await ctx.db
      .query("sessionProposals")
      .withIndex("by_session", (q) => q.eq("sessionId", proposal.sessionId))
      .collect();
    const removed = siblings.filter(
      ({ _id, mergedIntoId }) =>
        _id === proposal._id || mergedIntoId === proposal._id
    );
    const attachment = await ctx.db
      .query("sessionContributions")
      .withIndex("by_attached_proposal", (q) =>
        q.eq("attachedProposalId", proposal._id)
      )
      .collect();
    for (const contribution of attachment) {
      await detachContribution(ctx, contribution);
      await ctx.db.delete(contribution._id);
    }
    for (const item of removed) {
      await forgetIntention(ctx, item._id);
      await deleteHandoffsCiting(ctx, item);
      await ctx.db.delete(item._id);
    }
    await dropMergeSuggestionsTo(ctx, {
      proposals: siblings,
      removed: new Set(removed.map(({ _id }) => _id)),
    });
    return { deleted: true };
  },
  returns: v.object({ deleted: v.boolean() }),
});
