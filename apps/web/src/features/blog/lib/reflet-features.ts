/** "unstated" is only for other products: we read their pages, and they do not say. */
export type FeatureAnswer = "no" | "partial" | "unstated" | "yes";

interface RefletFeature {
  description: string;
  id: string;
  name: string;
  /** Where yes needs a word more. */
  note?: string;
  reflet: Exclude<FeatureAnswer, "unstated">;
}

/**
 * What Reflet does and does not do, once for every comparison. A post only
 * says how the other product answers, so two posts cannot disagree on Reflet.
 * The order here is the order of the rows.
 */
export const REFLET_FEATURES = [
  {
    description: "Feature requests and bug reports with comments",
    id: "requests",
    name: "Feedback board",
    reflet: "yes",
  },
  {
    description: "People vote for what they want",
    id: "voting",
    name: "Votes",
    reflet: "yes",
  },
  {
    description: "What is planned, in progress and shipped",
    id: "roadmap",
    name: "Public roadmap",
    reflet: "yes",
  },
  {
    description: "Release notes on a public page and in your app",
    id: "changelog",
    name: "Changelog",
    reflet: "yes",
  },
  {
    description: "Reports, chat and release notes inside your app",
    id: "widget",
    name: "In-app widgets",
    reflet: "yes",
  },
  {
    description: "NPS, CSAT and your own questions",
    id: "surveys",
    name: "Surveys",
    reflet: "yes",
  },
  {
    description: "Conversations with the people who write to you",
    id: "support",
    name: "Support inbox",
    reflet: "yes",
  },
  {
    description: "Answers people without a teammate",
    id: "supportAgent",
    name: "AI that answers customers",
    reflet: "no",
  },
  {
    description: "Help articles for your customers",
    id: "knowledgeBase",
    name: "Knowledge base",
    reflet: "no",
  },
  {
    description: "Suggests tags and flags the same request asked twice",
    id: "aiTriage",
    name: "AI triage",
    reflet: "yes",
  },
  {
    description: "Votes and comments appear without a refresh",
    id: "liveUpdates",
    name: "Live updates",
    reflet: "yes",
  },
  {
    description: "Issues linked to requests, and releases both ways",
    id: "github",
    name: "GitHub",
    reflet: "yes",
  },
  {
    description: "Requests connected to Jira issues",
    id: "jira",
    name: "Jira",
    note: "Planned",
    reflet: "no",
  },
  {
    description: "Messages about requests in your channels",
    id: "slack",
    name: "Slack",
    note: "Outage alerts only",
    reflet: "partial",
  },
  {
    description: "Requests from support conversations there",
    id: "intercom",
    name: "Intercom",
    reflet: "no",
  },
  {
    description: "Customer records next to requests",
    id: "salesforce",
    name: "Salesforce",
    reflet: "no",
  },
  {
    description: "What a customer pays, next to the request",
    id: "stripe",
    name: "Stripe customer data",
    reflet: "no",
  },
  {
    description: "Requests weighted by what customers pay",
    id: "revenue",
    name: "Revenue weighting",
    reflet: "no",
  },
  {
    description: "RICE and other scores worked out for you",
    id: "scoring",
    name: "Scoring formulas",
    note: "Priority and effort fields",
    reflet: "partial",
  },
  {
    description: "Read and write your data from code",
    id: "api",
    name: "REST API and webhooks",
    reflet: "yes",
  },
  {
    description: "The portal at an address of yours",
    id: "customDomain",
    name: "Custom domain",
    note: "On Pro",
    reflet: "yes",
  },
  {
    description: "Your colors, without the vendor’s name",
    id: "branding",
    name: "Custom branding",
    note: "On Pro",
    reflet: "yes",
  },
  {
    description: "The interface in the language of your users",
    id: "languages",
    name: "Several languages",
    note: "English only",
    reflet: "no",
  },
  {
    description: "Your team signs in through your identity provider",
    id: "sso",
    name: "SAML single sign-on",
    reflet: "no",
  },
  {
    description: "Read it, and change it for your own use",
    id: "sourceCode",
    name: "Source code available",
    reflet: "yes",
  },
  {
    description: "Run it on your own infrastructure",
    id: "selfHosting",
    name: "Self-hosting",
    reflet: "yes",
  },
  {
    description: "Know what it costs without a sales call",
    id: "publicPrices",
    name: "Published prices",
    reflet: "yes",
  },
] as const satisfies readonly RefletFeature[];

type RefletFeatureId = (typeof REFLET_FEATURES)[number]["id"];

/** How another product answers, by the id of the feature. */
export type CompetitorAnswers = Partial<Record<RefletFeatureId, FeatureAnswer>>;

/** One feature with everything a row shows. */
export interface ComparedFeature extends RefletFeature {
  competitor: FeatureAnswer;
}

/** The rows of a comparison: only what the post has an answer for. */
export function comparedFeatures(
  answers: CompetitorAnswers
): ComparedFeature[] {
  return REFLET_FEATURES.flatMap((feature) => {
    const competitor = answers[feature.id];
    return competitor ? [{ ...feature, competitor }] : [];
  });
}
