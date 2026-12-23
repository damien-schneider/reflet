import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

crons.daily(
  "cleanup deleted feedback",
  { hourUTC: 3, minuteUTC: 0 },
  internal.feedback.cleanup.permanentlyDeleteOldFeedback
);

crons.daily(
  "archive stale feedback",
  { hourUTC: 4, minuteUTC: 0 },
  internal.feedback.stale.archiveStaleFeedback,
  {}
);

crons.weekly(
  "send weekly team digest",
  { dayOfWeek: "monday", hourUTC: 9, minuteUTC: 0 },
  internal.notifications.weekly_digest.sendAllDigests,
  {}
);

crons.interval(
  "check scheduled releases",
  { minutes: 5 },
  internal.changelog.scheduling.checkMissedScheduledReleases
);

crons.daily(
  "prune api request logs",
  { hourUTC: 2, minuteUTC: 15 },
  internal.feedback.api_auth.pruneApiRequestLogs
);

crons.interval(
  "abandon stale survey responses",
  { minutes: 5 },
  internal.surveys.responses.abandonStaleResponses,
  {}
);

crons.hourly(
  "count the requests of large workspaces again",
  { minuteUTC: 20 },
  internal.billing.requests.room.refreshCounts,
  {}
);

crons.interval(
  "status health checks",
  { minutes: 1 },
  internal.status.healthCheck.runHealthChecks
);

crons.daily(
  "prune status history",
  { hourUTC: 3, minuteUTC: 30 },
  internal.status.history.pruneStatusHistory
);

crons.daily(
  "cleanup devtools credentials",
  { hourUTC: 3, minuteUTC: 45 },
  internal.devtools.tokens.cleanupExpiredDevtoolsCredentials
);

crons.interval(
  "check pending domain verification",
  { minutes: 5 },
  internal.domains.crons.checkPendingDomains
);

crons.daily(
  "drop unproven domains",
  { hourUTC: 5, minuteUTC: 15 },
  internal.domains.claims.dropUnproven,
  {}
);

crons.daily(
  "cleanup support inbound emails",
  { hourUTC: 2, minuteUTC: 45 },
  internal.support.email.inbound.retention.cleanupInboundEmails
);

crons.interval(
  "check support sending domains",
  { minutes: 5 },
  internal.support.email.domains.crons.checkSendingDomains
);

crons.daily(
  "cleanup team access credentials",
  { hourUTC: 3, minuteUTC: 50 },
  internal.team_access.tokens.cleanupExpiredTeamCredentials
);

crons.interval(
  "end interrupted sessions",
  { minutes: 15 },
  internal.sessions.lifecycle.expiry.endInterruptedSessions
);

crons.interval(
  "expire session audio",
  { hours: 1 },
  internal.sessions.ai.transcription_state.expireSessionAudio
);

crons.interval(
  "expire live sessions",
  { hours: 1 },
  internal.sessions.lifecycle.removal.expireLiveSessions
);

crons.daily(
  "purge deleted sessions",
  { hourUTC: 4, minuteUTC: 15 },
  internal.sessions.lifecycle.removal.purgeTombstones
);

crons.daily(
  "release lapsed agent claims",
  { hourUTC: 4, minuteUTC: 30 },
  internal.feedback.agent_claim_expiry.releaseLapsed,
  {}
);

crons.daily(
  "forget unsubscribed changelog addresses",
  { hourUTC: 4, minuteUTC: 45 },
  internal.changelog.subscribers.retention.purgeUnsubscribed,
  {}
);

crons.daily(
  "remove unused uploads",
  { hourUTC: 5, minuteUTC: 30 },
  internal.uploads.sweep.removeUnusedFiles,
  {}
);

export default crons;
