import { v } from "convex/values";
import type { Id } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import { internalQuery } from "../../_generated/server";
import { authComponent } from "../../auth/auth";
import { loadSession, sessionActorValidator } from "../access";
import {
  isAnalysisConfigured,
  isSpeakerDetectionConfigured,
  isTranscriptionConfigured,
} from "../ai/configuration";
import {
  LIVE_SESSION_LIMITS,
  SESSION_LIMITS,
  SESSION_LIST_LIMIT,
} from "../constants";
import { evidenceViewValidator, sessionGapValidator } from "../validators";
import {
  loadContinuation,
  loadContributedEvidence,
  loadHistory,
  shapeHandoffFor,
  shapeProposalList,
} from "./continuity";
import {
  loadSessionCapture,
  shapeEvidence,
  shapeMarks,
  shapeSegments,
} from "./detail";
import { intentionHistoryEntry, intentionUpdate } from "./intention_views";
import {
  handoffView,
  markView,
  proposalView,
  segmentView,
  sessionLimitsView,
  sessionSummaryView,
} from "./session_views";
import { shapeSessionSummary } from "./summary";

export const identity = internalQuery({
  args: { actor: sessionActorValidator },
  handler: async (ctx, { actor }) => {
    const organization = await ctx.db.get(actor.organizationId);
    if (!organization) {
      throw new Error("Workspace not found");
    }
    const user = await authComponent.getAnyUserById(ctx, actor.userId);
    return {
      analysisConfigured: isAnalysisConfigured(),
      limits: SESSION_LIMITS,
      liveLimits: LIVE_SESSION_LIMITS,
      organizationId: organization._id,
      organizationName: organization.name,
      speakersConfigured: isSpeakerDetectionConfigured(),
      transcriptionConfigured: isTranscriptionConfigured(),
      user: {
        email: user?.email || null,
        id: actor.userId,
        image: user?.image || null,
        name: user?.name || null,
      },
    };
  },
  returns: v.object({
    analysisConfigured: v.boolean(),
    limits: sessionLimitsView,
    liveLimits: sessionLimitsView,
    organizationId: v.id("organizations"),
    organizationName: v.string(),
    speakersConfigured: v.boolean(),
    transcriptionConfigured: v.boolean(),
    user: v.object({
      email: v.union(v.null(), v.string()),
      id: v.string(),
      image: v.union(v.null(), v.string()),
      name: v.union(v.null(), v.string()),
    }),
  }),
});

export const list = internalQuery({
  args: { actor: sessionActorValidator },
  handler: async (ctx, { actor }) => {
    const [mine, shared] = await Promise.all([
      ctx.db
        .query("sessions")
        .withIndex("by_org_author", (q) =>
          q
            .eq("organizationId", actor.organizationId)
            .eq("authorId", actor.userId)
        )
        .order("desc")
        .take(SESSION_LIST_LIMIT * 2),
      ctx.db
        .query("sessions")
        .withIndex("by_org_visibility", (q) =>
          q.eq("organizationId", actor.organizationId).eq("visibility", "team")
        )
        .order("desc")
        .take(SESSION_LIST_LIMIT * 2),
    ]);
    const byId = new Map(
      [...mine, ...shared]
        .filter(
          (session) =>
            session.deletedAt === undefined && session.surface !== "live"
        )
        .map((session) => [session._id, session])
    );
    const newest = [...byId.values()]
      .sort((a, b) => b.startedAt - a.startedAt)
      .slice(0, SESSION_LIST_LIMIT);
    return {
      sessions: await Promise.all(
        newest.map((session) => shapeSessionSummary(ctx, { actor, session }))
      ),
    };
  },
  returns: v.object({ sessions: v.array(sessionSummaryView) }),
});

const loadSessionRecords = (ctx: QueryCtx, sessionId: Id<"sessions">) =>
  Promise.all([
    loadSessionCapture(ctx, sessionId),
    ctx.db
      .query("sessionProposals")
      .withIndex("by_session", (q) => q.eq("sessionId", sessionId))
      .collect(),
    ctx.db
      .query("sessionHandoffs")
      .withIndex("by_session", (q) => q.eq("sessionId", sessionId))
      .collect(),
  ]);

export const detail = internalQuery({
  args: { actor: sessionActorValidator, sessionId: v.string() },
  handler: async (ctx, { actor, sessionId }) => {
    const session = await loadSession(ctx, {
      access: "read",
      actor,
      sessionId,
    });
    const [capture, proposals, handoffs] = await loadSessionRecords(
      ctx,
      session._id
    );
    const { events, evidence } = capture;
    const [summary, proposalViews, continuation, history, contributedEvidence] =
      await Promise.all([
        shapeSessionSummary(ctx, { actor, session }),
        shapeProposalList(ctx, {
          actor,
          capture,
          handoffs,
          proposals,
          session,
        }),
        loadContinuation(ctx, { actor, session }),
        loadHistory(ctx, { actor, proposals }),
        loadContributedEvidence(ctx, { actor, proposals }),
      ]);
    return {
      continuation,
      contributedEvidence,
      evidence: await Promise.all(
        evidence.map((item) => shapeEvidence(ctx, item))
      ),
      handoffs: await Promise.all(
        handoffs
          .sort((a, b) => b.createdAt - a.createdAt)
          .map((handoff) => shapeHandoffFor(ctx, { actor, handoff }))
      ),
      history,
      marks: shapeMarks(events),
      proposals: proposalViews,
      segments: shapeSegments(capture),
      session: {
        ...summary,
        canEdit: summary.isMine,
        gaps: session.gaps,
        startUrl: session.startUrl ?? null,
      },
    };
  },
  returns: v.object({
    continuation: v.union(v.null(), intentionUpdate),
    contributedEvidence: v.array(evidenceViewValidator),
    evidence: v.array(evidenceViewValidator),
    handoffs: v.array(handoffView),
    history: v.array(intentionHistoryEntry),
    marks: v.array(markView),
    proposals: v.array(proposalView),
    segments: v.array(segmentView),
    session: sessionSummaryView.extend({
      canEdit: v.boolean(),
      gaps: v.array(sessionGapValidator),
      startUrl: v.union(v.null(), v.string()),
    }),
  }),
});
