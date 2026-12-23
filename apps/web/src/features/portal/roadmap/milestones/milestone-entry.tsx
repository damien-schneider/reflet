"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import {
  Progress,
  ProgressIndicator,
  ProgressTrack,
} from "@ctrl-ui/react/ui/progress";
import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import { api } from "@reflet/backend/convex/_generated/api";
import { plannedDayLabel } from "@reflet/backend/convex/shared/calendar_day";
import { useQuery } from "convex/react";
import { useState } from "react";
import { RequestLinkRow } from "@/components/request/request-link-row";
import type { PortalLinks } from "@/features/portal/lib/portal-links";
import type { BoardMilestone } from "@/features/roadmap/lib/board";
import { nearDayLabel } from "@/lib/moment-label";

/** A customer reads a plan, not a deadline: no "3 days late" here. */
const whenText = ({
  completedAt,
  status,
  targetDate,
}: Pick<BoardMilestone, "completedAt" | "status" | "targetDate">):
  | string
  | null => {
  if (status === "completed") {
    return completedAt ? `Shipped ${nearDayLabel(completedAt)}` : "Shipped";
  }
  return targetDate === undefined
    ? null
    : `Planned for ${plannedDayLabel(targetDate)}`;
};

function MilestoneProgress({
  name,
  progress: { completed, percentage, total },
}: Pick<BoardMilestone, "name" | "progress">) {
  return (
    <div className="flex items-center gap-3">
      <Progress
        aria-label={`Progress of ${name}`}
        className="w-28 shrink-0"
        value={percentage}
      >
        <ProgressTrack>
          <ProgressIndicator />
        </ProgressTrack>
      </Progress>
      <Text as="span" numeric size="label" tone="muted">
        {completed} of {total} shipped
      </Text>
    </div>
  );
}

function MilestoneIdeas({
  links,
  milestone,
}: {
  links: PortalLinks;
  milestone: BoardMilestone;
}) {
  const [isWhole, setIsWhole] = useState(false);
  const detail = useQuery(
    api.organizations.milestones.get,
    isWhole ? { id: milestone._id, publicOnly: true } : "skip"
  );
  const { feedbackPreview, name, progress } = milestone;
  const ideas = detail?.feedback ?? feedbackPreview;
  const left = progress.total - ideas.length;
  return (
    <>
      <ul aria-label={`Ideas in ${name}`} className="flex flex-col gap-1.5">
        {ideas.map((idea) => (
          <li key={idea._id}>
            <RequestLinkRow
              href={links.idea(idea._id)}
              stageName={idea.organizationStatus?.name}
              status={idea.status}
              title={idea.title}
              voteCount={idea.voteCount}
            />
          </li>
        ))}
      </ul>
      {left > 0 ? (
        <Button
          aria-busy={isWhole || undefined}
          className="-ms-2.5 self-start pointer-coarse:min-h-11"
          disabled={isWhole}
          focusableWhenDisabled
          onClick={() => setIsWhole(true)}
          variant="quiet"
        >
          Show {left} more
        </Button>
      ) : null}
    </>
  );
}

/** What ships together, how far it is, and the ideas behind it. */
export function MilestoneEntry({
  links,
  milestone,
}: {
  links: PortalLinks;
  milestone: BoardMilestone;
}) {
  const { description, emoji, name, progress, status } = milestone;
  const when = whenText(milestone);
  const hasIdeas = progress.total > 0;
  return (
    <article className="flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <Heading
          className="min-w-0 text-pretty break-words"
          level={3}
          size="heading-3"
        >
          {emoji ? <span aria-hidden="true">{emoji} </span> : null}
          {name}
        </Heading>
        {when ? (
          <Text as="p" size="label" suppressHydrationWarning tone="muted">
            {when}
          </Text>
        ) : null}
      </div>
      {description ? (
        <Text as="p" className="max-w-prose text-pretty break-words">
          {description}
        </Text>
      ) : null}
      {hasIdeas && status === "active" ? (
        <MilestoneProgress name={name} progress={progress} />
      ) : null}
      {hasIdeas ? <MilestoneIdeas links={links} milestone={milestone} /> : null}
    </article>
  );
}
