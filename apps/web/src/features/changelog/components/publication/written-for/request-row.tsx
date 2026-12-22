import { Text } from "@ctrl-ui/react/ui/typography";
import Link from "next/link";
import { VisibilityMark } from "@/components/request/visibility-mark";
import { formatCount, votesText } from "@/components/request/vote/format-count";

interface RequestRowProps {
  /** Unlink, or link and dismiss. */
  actions?: React.ReactNode;
  href: string;
  isTeamOnly?: boolean;
  /** Undefined for a request that is only suggested. */
  requesterName?: string | null;
  title: string;
  voteCount: number;
}

const factOf = ({
  requesterName,
  voteCount,
}: Pick<RequestRowProps, "requesterName" | "voteCount">): string =>
  requesterName === undefined
    ? votesText(voteCount)
    : `${votesText(voteCount)}, first asked by ${requesterName ?? "a visitor"}`;

/** "48 Dark mode for the dashboard", with who asked first. */
export function RequestRow({
  actions,
  href,
  isTeamOnly = false,
  requesterName,
  title,
  voteCount,
}: RequestRowProps) {
  return (
    <li className="flex min-w-0 items-start gap-3">
      <Text
        aria-hidden="true"
        className="w-10 shrink-0"
        numeric
        weight="semibold"
      >
        {formatCount(voteCount)}
      </Text>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <Link
          className="focus-visible:outline-ring rounded-sm underline-offset-4 outline-none hover:underline focus-visible:outline-2"
          href={href}
        >
          <Text
            as="span"
            className="line-clamp-2 break-words"
            title={title}
            weight="medium"
          >
            {title}
          </Text>
        </Link>
        <Text as="span" size="caption" tone="muted">
          {factOf({ requesterName, voteCount })}
        </Text>
        {isTeamOnly ? (
          <VisibilityMark showLabel visibility="team_only" />
        ) : null}
      </div>
      {actions ? <div className="flex shrink-0 gap-1">{actions}</div> : null}
    </li>
  );
}
