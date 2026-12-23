"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import { Check, X } from "@phosphor-icons/react";
import { RequestRow } from "@/features/changelog/components/publication/written-for/request-row";
import type { ReleaseEditing } from "@/features/changelog/hooks/editor/use-release-editing";

/** What the text seems to answer, one yes or no each. */
export function SuggestedRequests({
  editing: { matches, org, writtenFor },
}: {
  editing: Pick<ReleaseEditing, "matches" | "org" | "writtenFor">;
}) {
  if (matches.matches.length === 0) {
    return null;
  }
  return (
    <div className="flex flex-col gap-3">
      <Text as="p" id="suggested-requests" size="caption" tone="muted">
        Your text seems to answer these too
      </Text>
      <ul aria-labelledby="suggested-requests" className="flex flex-col gap-3">
        {matches.matches.map(({ feedbackId, title, voteCount }) => (
          <RequestRow
            actions={
              <>
                <Button
                  aria-label={`Link ${title}`}
                  iconOnly
                  onClick={() => writtenFor.link([feedbackId])}
                  size="xs"
                  variant="surface"
                >
                  <Check aria-hidden="true" />
                </Button>
                <Button
                  aria-label={`Not this one: ${title}`}
                  iconOnly
                  onClick={() => matches.dismiss(feedbackId)}
                  size="xs"
                  variant="ghost"
                >
                  <X aria-hidden="true" />
                </Button>
              </>
            }
            href={`/dashboard/${org.slug}/feedback/${feedbackId}`}
            key={feedbackId}
            title={title}
            voteCount={voteCount}
          />
        ))}
      </ul>
    </div>
  );
}
