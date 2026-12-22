import { ArrowLink } from "@/components/list/arrow-link";
import type { InboxSummary } from "@/features/inbox/lib/inbox-types";

/** The server stops counting here. */
const COUNT_LIMIT = 100;

const closedLabel = (summary: InboxSummary | null | undefined): string => {
  const count = summary?.closedThisWeek ?? 0;
  if (count === 0) {
    return "Closed conversations";
  }
  return `${count >= COUNT_LIMIT ? "99+" : count} closed this week`;
};

interface ClosedLinkProps {
  href: string;
  summary: InboxSummary | null | undefined;
}

export function ClosedLink({ href, summary }: ClosedLinkProps) {
  return (
    <div className="px-3 pt-4">
      <ArrowLink href={href}>{closedLabel(summary)}</ArrowLink>
    </div>
  );
}
