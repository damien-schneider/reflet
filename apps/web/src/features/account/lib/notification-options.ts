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

/** A team works on requests. The people who send them call them ideas. */
export type Audience = "customer" | "team";

const SENT: Record<Audience, { one: string; shipped: string }> = {
  customer: { one: "an idea", shipped: "An idea shipped" },
  team: { one: "a request", shipped: "A request shipped" },
};

/** What a person hears about what they sent themselves. */
export const ownPushOptions = (audience: Audience) => {
  const { one } = SENT[audience];
  return [
    {
      hint: `When ${one} you sent moves to another stage.`,
      key: "notifyOnStatusChange",
      label: "Stage changes",
    },
    {
      hint: `When someone comments on ${one} you sent.`,
      key: "notifyOnNewComment",
      label: "New comments",
    },
    {
      hint: `When ${one} you sent reaches 10, 25, 50 votes and up.`,
      key: "notifyOnVoteMilestone",
      label: "Vote milestones",
    },
    {
      hint: "When a team answers a message you sent.",
      key: "notifyOnNewSupportMessage",
      label: "Support replies",
    },
  ] as const satisfies readonly NotificationOption<string>[];
};

const TEAM_EMAIL_OPTIONS = [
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
] as const satisfies readonly NotificationOption<string>[];

/** Only the last one is about somebody who has no team here. */
export const emailOptions = (audience: Audience) => {
  const { one, shipped } = SENT[audience];
  return [
    ...(audience === "team" ? TEAM_EMAIL_OPTIONS : []),
    {
      hint: `When ${one} you sent or voted for ships.`,
      key: "emailOnFeedbackShipped",
      label: shipped,
    },
  ] as const satisfies readonly NotificationOption<string>[];
};

export type PreferenceKey =
  | (typeof TEAM_PUSH_OPTIONS)[number]["key"]
  | ReturnType<typeof ownPushOptions>[number]["key"]
  | ReturnType<typeof emailOptions>[number]["key"];
