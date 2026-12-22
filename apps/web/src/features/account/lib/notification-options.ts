interface NotificationOption<TKey extends string> {
  hint: string;
  key: TKey;
  label: string;
}

/** What the team of a workspace hears about on its devices. */
export const TEAM_PUSH_OPTIONS = [
  {
    hint: "When a customer writes to the inbox of a workspace.",
    key: "notifyOnInboxMessage",
    label: "New messages in your inbox",
  },
  {
    hint: "When someone sends a request to a workspace you administer.",
    key: "notifyOnNewFeedback",
    label: "New requests",
  },
  {
    hint: "When an incident on a status page starts or ends.",
    key: "notifyOnIncident",
    label: "Incidents",
  },
  {
    hint: "When someone invites you to a workspace.",
    key: "notifyOnInvitation",
    label: "Invitations",
  },
] as const satisfies readonly NotificationOption<string>[];

/** What a person hears about the requests they sent themselves. */
export const OWN_PUSH_OPTIONS = [
  {
    hint: "When a request you sent moves to another stage.",
    key: "notifyOnStatusChange",
    label: "Stage changes",
  },
  {
    hint: "When someone comments on a request you sent.",
    key: "notifyOnNewComment",
    label: "New comments",
  },
  {
    hint: "When a request you sent reaches 10, 25, 50 votes and up.",
    key: "notifyOnVoteMilestone",
    label: "Vote milestones",
  },
  {
    hint: "When a team answers a message you sent.",
    key: "notifyOnNewSupportMessage",
    label: "Support replies",
  },
] as const satisfies readonly NotificationOption<string>[];

export const EMAIL_OPTIONS = [
  {
    hint: "One email until you open the conversation, not one per message.",
    key: "emailOnInboxMessage",
    label: "A customer writes",
  },
  {
    hint: "In workspaces you administer, also when it waits for your approval. Never for spam.",
    key: "emailOnNewFeedback",
    label: "A new request comes in",
  },
  {
    hint: "Requests, votes and stage changes in your workspaces, once a week.",
    key: "emailOnWeeklyDigest",
    label: "Weekly digest",
  },
  {
    hint: "When a request you sent or voted for ships.",
    key: "emailOnFeedbackShipped",
    label: "A request shipped",
  },
] as const satisfies readonly NotificationOption<string>[];

export type PreferenceKey =
  | (typeof TEAM_PUSH_OPTIONS)[number]["key"]
  | (typeof OWN_PUSH_OPTIONS)[number]["key"]
  | (typeof EMAIL_OPTIONS)[number]["key"];
