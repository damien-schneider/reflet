import type { api } from "@reflet/backend/convex/_generated/api";
import type { FunctionReturnType } from "convex/server";

export type ReleaseReport = NonNullable<
  FunctionReturnType<typeof api.changelog.announcements.queries.getReport>
>;

export interface ReportLine {
  count: number;
  label: string;
  /** Of everybody it was sent to. Undefined on the first line. */
  share?: number;
}

const shareOf = (count: number, sent: number): number =>
  sent === 0 ? 0 : Math.round((count / sent) * 100);

/** Sending is over long before that, so nothing sent means nobody to send to. */
const SENDING_MS = 30 * 60_000;

/** What to say while there is nothing to count. */
export const emptyReport = (
  { notifiedAt }: Pick<ReleaseReport, "notifiedAt">,
  now = Date.now()
): string =>
  notifiedAt !== null && now - notifiedAt < SENDING_MS
    ? "The emails are on their way."
    : "It went online without an email.";

/**
 * What became of the emails, in the order it happens. Openings are left out
 * while nobody opened one: the provider may not track them at all.
 */
export function reportLines({
  bounced,
  clicked,
  delivered,
  opened,
  sent,
}: ReleaseReport): ReportLine[] {
  if (sent === 0) {
    return [];
  }
  const line = (label: string, count: number): ReportLine => ({
    count,
    label,
    share: shareOf(count, sent),
  });
  return [
    { count: sent, label: "Sent" },
    ...(delivered > 0 ? [line("Arrived", delivered)] : []),
    ...(opened > 0 ? [line("Opened", opened)] : []),
    ...(clicked > 0 ? [line("Read the release", clicked)] : []),
    ...(bounced > 0 ? [line("Bounced", bounced)] : []),
  ];
}
