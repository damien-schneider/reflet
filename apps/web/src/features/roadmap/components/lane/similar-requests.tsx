"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import type { SimilarRequest } from "@/features/roadmap/hooks/use-new-request";
import type { BoardStage } from "@/features/roadmap/lib/board";
import { wordFor } from "@/lib/count-words";

interface SimilarRequestsProps {
  onPick: (request: SimilarRequest) => void;
  requests: readonly SimilarRequest[];
  stage: BoardStage;
}

/** Shown while a title is typed, so the same wish is not written down twice. */
export function SimilarRequests({
  onPick,
  requests,
  stage,
}: SimilarRequestsProps) {
  return (
    <div aria-live="polite" className="empty:hidden">
      {requests.length > 0 ? (
        <>
          <Text as="p" size="caption" tone="muted">
            Somebody may have asked for this already
          </Text>
          <ul className="-mx-1.5 mt-1 flex flex-col">
            {requests.map((request) => {
              const isHere = request.organizationStatus?._id === stage._id;
              return (
                <li
                  className="flex min-h-9 items-center gap-2 px-1.5"
                  key={request._id}
                >
                  <Text as="span" numeric size="label" weight="semibold">
                    {request.voteCount}
                    <span className="sr-only">
                      {wordFor(request.voteCount, "vote", "votes")}
                    </span>
                  </Text>
                  <Text
                    as="span"
                    className="min-w-0 flex-1 truncate"
                    size="label"
                    title={request.title}
                  >
                    {request.title}
                  </Text>
                  {isHere ? (
                    <Text as="span" size="caption" tone="muted">
                      Here already
                    </Text>
                  ) : (
                    <Button
                      aria-label={`Move ${request.title} to ${stage.name}`}
                      onClick={() => onPick(request)}
                      size="xs"
                      variant="surface"
                    >
                      Move here
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      ) : null}
    </div>
  );
}
