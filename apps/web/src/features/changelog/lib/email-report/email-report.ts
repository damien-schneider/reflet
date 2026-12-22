import type { api } from "@reflet/backend/convex/_generated/api";
import type { FunctionReturnType } from "convex/server";
import type { ReleaseReport } from "@/features/changelog/lib/editor/report";
import type { ReleaseRow } from "@/features/changelog/lib/releases/release-copy";
import { dayLabel } from "@/lib/moment-label";

export type EmailStats = FunctionReturnType<
  typeof api.email.analytics.getEmailStats
>;
export type EmailTypeStats = FunctionReturnType<
  typeof api.email.analytics.getEmailStatsByType
>[number];
export type RecentEmail = FunctionReturnType<
  typeof api.email.analytics.getRecentEmails
>[number];

export const PERIODS = [
  { label: "Last 7 days", value: "7" },
  { label: "Last 30 days", value: "30" },
  { label: "Last 90 days", value: "90" },
] as const;

export type Period = (typeof PERIODS)[number]["value"];

export const DEFAULT_PERIOD: Period = "30";

export const periodFrom = (value: string | null): Period =>
  PERIODS.find((period) => period.value === value)?.value ?? DEFAULT_PERIOD;

/** Mail providers start to distrust a sender around here. */
const HIGH_BOUNCE_RATE = 0.05;

const DAY_MS = 86_400_000;

const countText = (value: number, isPartial = false): string =>
  `${value.toLocaleString("en")}${isPartial ? "+" : ""}`;

export const percentText = (share: number): string =>
  `${Math.round(share * 100)}%`;

/** "In the last 30 days, 218 emails went out and 48% were opened." */
export function statsSentence(stats: EmailStats, period: Period): string {
  const { isPartial, openRate, opened, total } = stats;
  if (total === 0) {
    return `No email went out in the last ${period} days.`;
  }
  const emails = `${countText(total, isPartial)} ${total === 1 ? "email" : "emails"} went out`;
  const openings =
    opened > 0 ? ` and ${percentText(openRate)} were opened` : "";
  return `In the last ${period} days, ${emails}${openings}.`;
}

export const hasBounceProblem = ({ bounceRate }: EmailStats): boolean =>
  bounceRate > HIGH_BOUNCE_RATE;

/** The releases of the period that were sent to somebody. */
export const sentReleases = (
  published: readonly ReleaseRow[],
  period: Period,
  now = Date.now()
): ReleaseRow[] =>
  published.filter(
    ({ publishedAt = 0, sentCount = 0 }) =>
      sentCount > 0 && publishedAt >= now - Number(period) * DAY_MS
  );

/** The numbers of one release, or a dash where nothing is known. */
export function releaseNumbers({
  delivered,
  isPartial,
  opened,
  sent,
}: ReleaseReport): { arrived: string; opened: string; sent: string } {
  const share = (count: number) =>
    count === 0 || sent === 0 ? "–" : percentText(count / sent);
  return {
    arrived: share(delivered),
    opened: share(opened),
    sent: countText(sent, isPartial),
  };
}

/** Why an email left. Release emails have rows of their own above these. */
const TYPE_LABELS: Record<string, string> = {
  changelog_notification: "New releases, to your subscribers",
  feedback_shipped: "Releases, to the people who asked",
  invitation: "Invitations to your workspace",
  new_feedback_alert: "New requests, to your team",
  password_reset: "Password resets",
  support_contact_confirmation: "Confirmations of a message",
  support_forwarding_test: "Tests of your support address",
  support_inbox_alert: "New messages, to your team",
  support_reply: "Replies to customers",
  support_reply_notice: "Notices about a reply",
  verification: "Address checks",
  weekly_digest: "Weekly summaries",
  welcome: "Welcome emails",
};

export interface TypeRow {
  detail: string;
  label: string;
  type: string;
}

/** Every kind of email, the most frequent first. */
export const typeRows = (stats: readonly EmailTypeStats[]): TypeRow[] =>
  [...stats]
    .sort((a, b) => b.total - a.total)
    .map(({ bounced, emailType, opened, total }) => ({
      detail: [
        `${countText(total)} sent`,
        opened > 0 ? `${countText(opened)} opened` : null,
        bounced > 0 ? `${countText(bounced)} came back` : null,
      ]
        .filter((part) => part !== null)
        .join(", "),
      label: TYPE_LABELS[emailType] ?? "Other emails",
      type: emailType,
    }));

const PROBLEMS: Record<string, string> = {
  bounced: "The address refused it",
  complained: "Marked as spam",
  failed: "It could not be sent",
};

export interface Problem {
  detail: string;
  id: string;
  to: string;
}

/** The addresses worth a look, among the newest emails. */
export const problemsOf = (emails: readonly RecentEmail[]): Problem[] =>
  emails.flatMap(({ _id, sentAt, status, subject, to }) => {
    const problem = PROBLEMS[status];
    return problem
      ? [
          {
            detail: `${problem} on ${dayLabel(sentAt)}: ${subject}`,
            id: _id,
            to,
          },
        ]
      : [];
  });
