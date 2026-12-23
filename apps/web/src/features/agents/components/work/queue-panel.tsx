"use client";

import { Text } from "@ctrl-ui/react/ui/typography";
import { RequestTitle } from "@/features/agents/components/work/request-title";
import {
  WorkRow,
  WorkSection,
} from "@/features/agents/components/work/work-section";
import type { QueuedRequest } from "@/features/agents/lib/agent-work";
import { priorityLabel } from "@/features/agents/lib/agent-work";
import { useProjectContext } from "@/features/project/components/project-context";
import { countOf } from "@/lib/count-words";

function votesLabel(voteCount: number): string {
  if (voteCount === 0) {
    return "No votes";
  }
  return countOf(voteCount, "vote");
}

export function QueuePanel({
  requests,
}: {
  requests: readonly QueuedRequest[];
}) {
  const { orgSlug } = useProjectContext();
  return (
    <WorkSection
      emptyLine="The queue is empty. Every open request is claimed, shipped or closed."
      isEmpty={requests.length === 0}
      note="Priority first, then votes, then oldest"
      title="Next in the queue"
    >
      {requests.map((request, index) => (
        <WorkRow
          className="flex items-center gap-3 px-4 py-2.75"
          key={request.feedbackId}
        >
          <Text className="w-2.5 shrink-0" numeric size="caption" tone="muted">
            {index + 1}
          </Text>
          <RequestTitle
            feedbackId={request.feedbackId}
            orgSlug={orgSlug}
            title={request.title}
          />
          {request.priority === "none" ? null : (
            <Text size="caption" tone="muted" weight="medium">
              {priorityLabel(request.priority)}
            </Text>
          )}
          <Text className="w-14 shrink-0 text-end" size="caption" tone="muted">
            {votesLabel(request.voteCount)}
          </Text>
        </WorkRow>
      ))}
    </WorkSection>
  );
}
