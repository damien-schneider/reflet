import { v } from "convex/values";
import { sessionsTables } from "../tableFields";
import {
  elementRefValidator,
  formulationValidator,
  frameValidator,
  linkableEventKindValidator,
  transcriptionStateValidator,
} from "../validators";
import { proposalLinks } from "./intention_views";

const maybeString = v.union(v.null(), v.string());
const maybeNumber = v.union(v.null(), v.number());

const proposalFields = sessionsTables.sessionProposals.validator.fields;

/** What was on the screen while something was said. */
export const segmentContextView = v.object({
  atMs: v.number(),
  durationMs: maybeNumber,
  element: v.union(v.null(), elementRefValidator),
  evidenceId: v.union(v.null(), v.id("sessionEvidence")),
  evidenceMatch: v.union(
    v.null(),
    v.literal("exact"),
    v.literal("approximate")
  ),
  evidenceOffsetMs: maybeNumber,
  frame: v.union(v.null(), frameValidator),
  kind: v.union(linkableEventKindValidator, v.literal("screenshot")),
  label: v.string(),
  pointer: v.union(v.null(), v.object({ x: v.number(), y: v.number() })),
  url: maybeString,
});

/** What `shapeSegment` returns. */
export const segmentView = sessionsTables.sessionSegments.validator
  .pick("endMs", "revision", "source", "startMs", "text", "textOrigin")
  .extend({
    audioExpiresAt: maybeNumber,
    context: v.array(segmentContextView),
    contextAmbiguous: v.boolean(),
    contextCorrectedAt: maybeNumber,
    contextOrigin: v.union(
      v.literal("auto"),
      v.literal("human"),
      v.literal("unknown")
    ),
    hasAudio: v.boolean(),
    id: v.id("sessionSegments"),
    language: maybeString,
    speech: v.union(
      v.null(),
      v.array(v.object({ speaker: maybeString, text: v.string() }))
    ),
    transcription: v.object({
      attempts: v.number(),
      error: maybeString,
      state: transcriptionStateValidator,
    }),
  });

/** What `shapeProposal` returns. */
export const proposalView = sessionsTables.sessionProposals.validator
  .pick(
    "certainty",
    "clarifications",
    "decision",
    "evidenceIds",
    "need",
    "needsReview",
    "observed",
    "origin",
    "revision",
    "segmentIds",
    "setAside",
    "unknowns",
    "updatedAt"
  )
  .extend({
    ...proposalLinks.fields,
    callout: maybeString,
    calloutSegmentId: v.union(v.null(), v.id("sessionSegments")),
    calloutTarget: v.union(
      v.null(),
      v.object({
        element: v.union(v.null(), elementRefValidator),
        evidenceId: v.id("sessionEvidence"),
      })
    ),
    feedbackId: v.union(v.null(), v.id("feedback")),
    formulation: formulationValidator,
    handedOffRevision: maybeNumber,
    id: v.id("sessionProposals"),
    mergedIntoId: v.union(v.null(), v.id("sessionProposals")),
    mergeSuggestion: v.union(
      v.null(),
      v.object({
        reason: v.string(),
        withIds: v.array(v.id("sessionProposals")),
      })
    ),
    question: maybeString,
    refinement: v.union(
      v.null(),
      v.object({
        error: maybeString,
        state: proposalFields.refinement.fields.state,
      })
    ),
    response: maybeString,
    verification: v.union(
      v.null(),
      v.object({
        at: v.number(),
        note: maybeString,
        sessionId: v.union(v.null(), v.id("sessions")),
        status: proposalFields.verification.fields.status,
      })
    ),
  });

/** What `shapeHandoff` returns. */
export const handoffView = sessionsTables.sessionHandoffs.validator
  .pick("brief", "createdAt", "deliveries", "evidenceIds")
  .extend({
    id: v.id("sessionHandoffs"),
    proposals: v.array(
      v.object({
        id: v.id("sessionProposals"),
        need: v.string(),
        revision: v.number(),
      })
    ),
  });

export const markView = v.object({
  atMs: v.number(),
  kind: v.union(
    v.literal("mark"),
    v.literal("select"),
    v.literal("navigation")
  ),
  label: v.string(),
  note: maybeString,
  url: maybeString,
});

export const analysisStatusView = v.object({
  analyzedRevision: maybeNumber,
  error: maybeString,
  proposalCount: maybeNumber,
  state: sessionsTables.sessions.validator.fields.analysis.fields.state,
  transcriptRevision: v.number(),
  updatedAt: maybeNumber,
});

export const sessionSummaryView = sessionsTables.sessions.validator
  .pick("collection", "startedAt", "surface", "title", "visibility")
  .extend({
    analysis: analysisStatusView,
    authorName: maybeString,
    counts: v.object({
      evidence: v.number(),
      failedSegments: v.number(),
      handoffs: v.number(),
      kept: v.number(),
      pendingSegments: v.number(),
      proposals: v.number(),
      segments: v.number(),
    }),
    durationMs: v.number(),
    endedAt: maybeNumber,
    id: v.id("sessions"),
    isMine: v.boolean(),
  });

/** `SESSION_LIMITS`, for the panel that records. */
export const sessionLimitsView = v.object({
  audioRetentionMs: v.number(),
  maxDurationMs: v.number(),
  maxEvents: v.number(),
  maxEventsPerBatch: v.number(),
  maxEvidence: v.number(),
  maxImageBytes: v.number(),
  maxLocalBufferBytes: v.number(),
  maxSegmentBytes: v.number(),
  maxSegmentMs: v.number(),
  maxSegments: v.number(),
  maxVisibleElements: v.number(),
  minAutoCaptureIntervalMs: v.number(),
  warnBeforeLimitMs: v.number(),
});
