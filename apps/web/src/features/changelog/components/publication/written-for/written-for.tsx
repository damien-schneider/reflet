"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Skeleton } from "@ctrl-ui/react/ui/skeleton";
import { Text } from "@ctrl-ui/react/ui/typography";
import { Plus, Sparkle, X } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useQuery } from "convex/react";
import { RequestPicker } from "@/components/request/find/request-picker";
import { RequestRow } from "@/features/changelog/components/publication/written-for/request-row";
import { SuggestedRequests } from "@/features/changelog/components/publication/written-for/suggested-requests";
import type { ReleaseEditing } from "@/features/changelog/hooks/editor/use-release-editing";
import type { WrittenFor as Requests } from "@/features/changelog/hooks/editor/use-written-for";
import { wordFor } from "@/lib/count-words";

const HEADING_ID = "written-for";

/** Offers the rest of the milestone, instead of linking it unasked. */
function MilestoneRest({
  milestoneId,
  writtenFor,
}: {
  milestoneId: Id<"milestones">;
  writtenFor: Requests;
}) {
  const milestone = useQuery(api.organizations.milestones.get, {
    id: milestoneId,
  });
  const linkedIds = new Set(writtenFor.requests.map(({ id }) => id));
  const rest =
    milestone?.feedback.filter(({ _id }) => !linkedIds.has(_id)) ?? [];
  if (writtenFor.isLoading || rest.length === 0) {
    return null;
  }
  return (
    <div className="flex flex-wrap items-center gap-x-2">
      <Text size="label" tone="muted">
        {rest.length} more in {milestone?.name}.
      </Text>
      <Button
        className="-ms-2 [--cui-button-padding-inline:0.5rem]"
        onClick={() => writtenFor.link(rest.map(({ _id }) => _id))}
        variant="surface"
      >
        Link {wordFor(rest.length, "it", "them")}
      </Button>
    </div>
  );
}

function FindRequests({
  editing: { matches, text },
}: {
  editing: Pick<ReleaseEditing, "matches" | "text">;
}) {
  const { description } = text.text;
  const isOnline = text.release?.publishedAt !== undefined;
  if (isOnline || !description.trim()) {
    return null;
  }
  return (
    <Button
      className="[--cui-button-padding-inline:0.5rem]"
      disabled={matches.isMatching}
      focusableWhenDisabled
      onClick={() => matches.find(description)}
      variant="quiet"
    >
      <Sparkle aria-hidden="true" />
      {matches.isMatching ? "Looking…" : "Find them for me"}
    </Button>
  );
}

/** The requests this release answers. Their people hear about it. */
export function WrittenFor({ editing }: { editing: ReleaseEditing }) {
  const { org, text, writtenFor } = editing;
  const milestoneId = text.release?.milestoneId;
  return (
    <section aria-labelledby={HEADING_ID} className="flex flex-col gap-3">
      <Text as="p" id={HEADING_ID} size="caption" tone="muted" weight="medium">
        Written for
      </Text>
      {writtenFor.isLoading ? (
        <Skeleton aria-label="Loading requests" className="h-10 w-full" />
      ) : null}
      {writtenFor.requests.length > 0 ? (
        <ul aria-labelledby={HEADING_ID} className="flex flex-col gap-3.5">
          {writtenFor.requests.map((request) => (
            <RequestRow
              actions={
                <Button
                  aria-label={`Unlink ${request.title}`}
                  iconOnly
                  onClick={() => writtenFor.unlink(request)}
                  size="xs"
                  variant="ghost"
                >
                  <X aria-hidden="true" />
                </Button>
              }
              href={`/dashboard/${org.slug}/feedback/${request.id}`}
              isTeamOnly={request.isInternal}
              key={request.id}
              requesterName={request.requesterName}
              title={request.title}
              voteCount={request.voteCount}
            />
          ))}
        </ul>
      ) : null}
      <SuggestedRequests editing={editing} />
      {milestoneId ? (
        <MilestoneRest milestoneId={milestoneId} writtenFor={writtenFor} />
      ) : null}
      <div className="flex flex-wrap items-center gap-x-1">
        <RequestPicker
          linkTo="release"
          onPick={({ _id }) => writtenFor.link([_id])}
          organizationId={org._id}
        >
          <Button
            className="-ms-2 [--cui-button-padding-inline:0.5rem]"
            variant="quiet"
          >
            <Plus aria-hidden="true" />
            {writtenFor.requests.length > 0
              ? "Link another request"
              : "Link a request"}
          </Button>
        </RequestPicker>
        <FindRequests editing={editing} />
      </div>
    </section>
  );
}
