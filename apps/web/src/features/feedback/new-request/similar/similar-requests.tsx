import { Text } from "@ctrl-ui/react/ui/typography";
import Link from "next/link";
import type { ReactNode } from "react";
import { StageIcon } from "@/components/request/stage/stage-icon";
import { votesText } from "@/components/request/vote/format-count";
import type {
  RequestCard,
  RequestId,
} from "@/features/feedback/workspace/types";

interface SimilarRequestsProps {
  /** What can be done with one of them, at the end of its last line. */
  action?: (request: RequestCard) => ReactNode;
  /** Said above them. */
  children: string;
  hrefOf: (requestId: RequestId) => string;
  requests: readonly RequestCard[];
}

function SimilarRow({
  action,
  hrefOf,
  request,
}: Pick<SimilarRequestsProps, "action" | "hrefOf"> & {
  request: RequestCard;
}) {
  return (
    <li className="flex flex-col px-1 py-1.5">
      <Link
        className="min-w-0 hover:underline"
        href={hrefOf(request._id)}
        rel="noopener"
        target="_blank"
        title={request.title}
      >
        <Text as="span" className="block truncate" size="label" weight="medium">
          {request.title}
        </Text>
      </Link>
      <div className="flex min-h-6 min-w-0 items-center gap-2.5">
        <Text
          as="span"
          className="shrink-0"
          numeric
          size="caption"
          tone="muted"
        >
          {votesText(request.voteCount)}
        </Text>
        <StageIcon
          className="flex-1"
          label={request.organizationStatus?.name}
          status={request.status}
        />
        {action?.(request)}
      </div>
    </li>
  );
}

/** What people asked for before, so the same wish is not written down twice. */
export function SimilarRequests({
  action,
  children,
  hrefOf,
  requests,
}: SimilarRequestsProps) {
  return (
    <div aria-live="polite" className="empty:hidden">
      {requests.length > 0 ? (
        <section
          aria-label="Similar requests"
          className="animate-in fade-in flex flex-col duration-(--duration-base) motion-reduce:animate-none"
        >
          <div className="px-1">
            <Text size="label" tone="muted">
              {children}
            </Text>
          </div>
          <ul>
            {requests.map((request) => (
              <SimilarRow
                action={action}
                hrefOf={hrefOf}
                key={request._id}
                request={request}
              />
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
