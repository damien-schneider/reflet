"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Skeleton } from "@ctrl-ui/react/ui/skeleton";
import { Text } from "@ctrl-ui/react/ui/typography";
import { Plus, X } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { useState } from "react";
import { ArrowLink } from "@/components/list/arrow-link";
import { RequestLinkRow } from "@/components/request/request-link-row";
import { RequestPicker } from "@/components/request/request-picker";
import type { MilestoneActions } from "@/features/roadmap/hooks/milestones/use-milestone-actions";
import type { BoardMilestone } from "@/features/roadmap/lib/board";

const MAX_RESULTS = 8;

interface MilestoneRequestsProps {
  /** Admins link and unlink. Everybody else reads. */
  actions: MilestoneActions | null;
  base: string;
  milestone: BoardMilestone;
}

function LinkRequest({
  actions,
  linkedIds,
  milestone,
}: {
  actions: MilestoneActions;
  linkedIds: ReadonlySet<string>;
  milestone: BoardMilestone;
}) {
  const [search, setSearch] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const requests = useQuery(
    api.feedback.list.listByOrganization,
    isOpen ? { organizationId: milestone.organizationId } : "skip"
  );
  const needle = search.trim().toLowerCase();

  return (
    <RequestPicker
      onOpenChange={setIsOpen}
      onPick={(request) => actions.link(milestone, request._id)}
      onSearchChange={setSearch}
      requests={requests
        ?.filter(
          ({ _id, title }) =>
            !linkedIds.has(_id) && title.toLowerCase().includes(needle)
        )
        .slice(0, MAX_RESULTS)}
      search={search}
    >
      <Button variant="surface">
        <Plus aria-hidden="true" />
        Link a request
      </Button>
    </RequestPicker>
  );
}

/** The inside of an open milestone: what it is about, and what is in it. */
export function MilestoneRequests({
  actions,
  base,
  milestone,
}: MilestoneRequestsProps) {
  const detail = useQuery(api.organizations.milestones.get, {
    id: milestone._id,
  });
  const requests = detail?.feedback ?? [];

  return (
    <div className="flex flex-col gap-4 px-4 pt-1 pb-5">
      {milestone.description ? (
        <Text as="p" className="max-w-prose text-pretty" tone="muted">
          {milestone.description}
        </Text>
      ) : null}
      {detail === undefined ? (
        <Skeleton aria-label="Loading requests" className="h-11 w-full" />
      ) : null}
      {detail && requests.length === 0 ? (
        <Text as="p" tone="muted">
          No request is in this milestone yet.
        </Text>
      ) : null}
      {requests.length > 0 ? (
        <ul className="flex flex-col gap-1.5">
          {requests.map((request) => (
            <li className="flex items-center gap-1" key={request._id}>
              <RequestLinkRow
                className="min-w-0 flex-1"
                href={`${base}/feedback/${request._id}`}
                stageName={request.organizationStatus?.name}
                status={request.status}
                title={request.title}
                voteCount={request.voteCount}
              />
              {actions ? (
                <Button
                  aria-label={`Unlink ${request.title}`}
                  iconOnly
                  onClick={() => actions.unlink(milestone, request)}
                  size="xs"
                  variant="ghost"
                >
                  <X aria-hidden="true" />
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
      <div className="flex flex-wrap items-center gap-4">
        {actions ? (
          <LinkRequest
            actions={actions}
            linkedIds={new Set(requests.map(({ _id }) => _id))}
            milestone={milestone}
          />
        ) : null}
        {requests.length > 0 ? (
          <ArrowLink href={`${base}/roadmap?milestone=${milestone._id}`}>
            See them on the board
          </ArrowLink>
        ) : null}
      </div>
    </div>
  );
}
