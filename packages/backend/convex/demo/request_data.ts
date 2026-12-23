import type { FeedbackStatusValue } from "../shared/validators";

interface DemoReply {
  /** A customer key, or "team" for the workspace owner. */
  by: string;
  hoursAgo: number;
  text: string;
}

export interface DemoRequest {
  against?: number;
  asker: string;
  daysAgo: number;
  description: string;
  key: string;
  priority?: "critical" | "high" | "low" | "medium";
  replies?: DemoReply[];
  status: FeedbackStatusValue;
  tags: string[];
  title: string;
  votes: number;
  waitsForApproval?: boolean;
}

export const DEMO_REQUESTS: DemoRequest[] = [
  {
    against: 4,
    asker: "sofia",
    daysAgo: 48,
    description:
      "We work nights. The white dashboard hurts our eyes after midnight. Could it follow the theme I’ve set on my Mac?",
    key: "dark-mode",
    priority: "high",
    replies: [
      {
        by: "tomas",
        hoursAgo: 28,
        text: "We use the dashboard on a wall display overnight. Can we keep it dark even when the room gets brighter?",
      },
      {
        by: "ada",
        hoursAgo: 4,
        text: "I switch between a bright office and a dim control room. Matching my system settings would save me a trip to Preferences.",
      },
      {
        by: "team",
        hoursAgo: 2,
        text: "In January, you’ll be able to choose a theme or follow your system settings.",
      },
    ],
    status: "planned",
    tags: ["enhancement"],
    title: "Dark mode for the dashboard",
    votes: 52,
  },
  {
    asker: "ada",
    daysAgo: 1,
    description: "We only see new ideas when someone mentions them.",
    key: "slack-alerts",
    priority: "medium",
    replies: [
      {
        by: "priya",
        hoursAgo: 9,
        text: "Same here. A daily summary in one channel would already help.",
      },
    ],
    status: "open",
    tags: ["feature-request"],
    title: "Slack alerts for new feedback",
    votes: 24,
  },
  {
    against: 1,
    asker: "jonas",
    daysAgo: 2,
    description: "Our security team needs single sign on before we can renew.",
    key: "okta",
    priority: "critical",
    status: "open",
    tags: ["feature-request"],
    title: "Sign in with Okta",
    votes: 18,
  },
  {
    asker: "tomas",
    daysAgo: 7,
    description:
      "Our agents switch to dark mode at 6 pm. The widget stays white.",
    key: "system-theme",
    status: "open",
    tags: ["enhancement"],
    title: "Match the system theme",
    votes: 11,
  },
  {
    asker: "tomas",
    daysAgo: 33,
    description: "We paste the roadmap into our board deck every month.",
    key: "export-csv",
    priority: "medium",
    replies: [
      {
        by: "team",
        hoursAgo: 5,
        text: "The first version exports what you see: columns, votes and owners.",
      },
      {
        by: "sofia",
        hoursAgo: 50,
        text: "Can the export keep our column names?",
      },
    ],
    status: "in_progress",
    tags: ["feature-request"],
    title: "Export the roadmap to CSV",
    votes: 31,
  },
  {
    asker: "priya",
    daysAgo: 19,
    description: "I’d like to publish a draft from our build pipeline.",
    key: "release-api",
    status: "planned",
    tags: ["feature-request"],
    title: "Publish release notes from the API",
    votes: 14,
  },
  {
    asker: "ada",
    daysAgo: 26,
    description: "Customers don’t recognize the link we send them.",
    key: "own-domain",
    status: "in_progress",
    tags: ["enhancement"],
    title: "Use our own domain for the widget",
    votes: 9,
  },
  {
    asker: "sofia",
    daysAgo: 64,
    description:
      "Every Monday I rebuild the same report by hand for our operations meeting.",
    key: "monday-report",
    status: "completed",
    tags: ["feature-request"],
    title: "Get a report every Monday",
    votes: 38,
  },
  {
    asker: "jonas",
    daysAgo: 71,
    description: "Uploads over 20 MB stop at 99% and never finish.",
    key: "large-uploads",
    status: "completed",
    tags: ["bug-report"],
    title: "Large uploads stop at 99%",
    votes: 22,
  },
  {
    asker: "priya",
    daysAgo: 90,
    description: "I keep losing filters when I go back to the list.",
    key: "saved-filters",
    status: "completed",
    tags: ["enhancement"],
    title: "Keep my filters when I come back",
    votes: 17,
  },
  {
    asker: "camille",
    daysAgo: 1,
    description:
      "The invoice page shows last month’s total. I refreshed twice.",
    key: "invoice-total",
    status: "open",
    tags: ["bug-report"],
    title: "Invoice total is out of date",
    votes: 1,
    waitsForApproval: true,
  },
];
