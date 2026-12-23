import { v } from "convex/values";
import {
  appliedChangeValidator,
  intentionTables,
  verdictValidator,
} from "../intentions/tableFields";
import { sessionsTables } from "../tableFields";

const proposalFields = sessionsTables.sessionProposals.validator.fields;
const contributionFields =
  intentionTables.sessionContributions.validator.fields;

const maybeString = v.union(v.null(), v.string());
const maybeNumber = v.union(v.null(), v.number());

export const contributionState = v.union(
  v.literal("recording"),
  v.literal("analyzing"),
  v.literal("ready"),
  v.literal("no_change"),
  v.literal("failed")
);

const appliedChangeView = appliedChangeValidator
  .pick("at", "fields", "revision")
  .extend({ byName: maybeString });

/** What a session adds to an earlier intention, with that intention. */
export const intentionUpdate = v.object({
  contribution: v.object({
    answers: contributionFields.answers,
    applied: v.array(appliedChangeView),
    baseRevision: v.number(),
    changes: contributionFields.changes,
    detachedAt: maybeNumber,
    id: v.id("sessionContributions"),
    intentionId: v.id("sessionProposals"),
    needsShareConsent: v.boolean(),
    origin: contributionFields.origin,
    question: maybeString,
    sharedAt: maybeNumber,
    stale: v.boolean(),
    state: contributionState,
    verdict: v.union(v.null(), verdictValidator),
  }),
  intention: v.union(
    v.null(),
    v.object({
      id: v.id("sessionProposals"),
      need: v.string(),
      observed: v.string(),
      question: maybeString,
      response: maybeString,
      revision: v.number(),
      sessionId: v.id("sessions"),
      sessionTitle: v.string(),
      setAside: v.array(v.string()),
      unknowns: v.array(v.string()),
      verification: v.union(
        v.null(),
        v.object({
          at: v.number(),
          sessionId: v.union(v.null(), v.id("sessions")),
          status: proposalFields.verification.fields.status,
        })
      ),
    })
  ),
});

/** How a proposal relates to other sessions. */
export const proposalLinks = v.object({
  attachment: v.union(
    v.null(),
    v.object({
      contributionId: v.id("sessionContributions"),
      intentionId: v.id("sessionProposals"),
      need: v.string(),
    })
  ),
  intentionSuggestion: v.union(
    v.null(),
    v.object({
      intentionId: v.id("sessionProposals"),
      need: v.string(),
      needsShareConsent: v.boolean(),
      reason: v.string(),
      sessionId: v.id("sessions"),
      sessionTitle: v.string(),
    })
  ),
  lastHandoff: v.union(
    v.null(),
    v.object({
      at: v.number(),
      need: v.string(),
      response: maybeString,
      revision: v.number(),
      unknowns: v.union(v.null(), v.array(v.string())),
    })
  ),
});

export const intentionHistoryEntry = v.object({
  applied: v.array(appliedChangeView),
  detachedAt: maybeNumber,
  evidenceIds: v.array(v.id("sessionEvidence")),
  extractsHidden: v.boolean(),
  id: v.id("sessionContributions"),
  intentionId: v.id("sessionProposals"),
  origin: contributionFields.origin,
  quotes: v.array(
    v.object({
      context: v.array(v.string()),
      segmentId: v.id("sessionSegments"),
      startMs: v.number(),
      text: v.string(),
    })
  ),
  session: v.object({
    canOpen: v.boolean(),
    id: v.id("sessions"),
    startedAt: v.number(),
    title: v.string(),
  }),
});
