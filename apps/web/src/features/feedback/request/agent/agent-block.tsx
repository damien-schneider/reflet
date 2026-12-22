"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import { TerminalWindowIcon } from "@phosphor-icons/react";
import { format } from "date-fns";
import { useReleaseClaim } from "@/features/agents/hooks/use-release-claim";
import { leaseProgress } from "@/features/agents/lib/agent-work";
import { AgentMenu } from "@/features/feedback/request/agent/agent-menu";
import { useAgentPrompt } from "@/features/feedback/request/agent/use-agent-prompt";
import { PaneBlock } from "@/features/feedback/request/answer/pane-block";
import type { RequestDetail } from "@/features/feedback/workspace/types";
import { useMinute } from "@/hooks/use-minute";
import { momentLabel } from "@/lib/moment-label";

type Claim = NonNullable<RequestDetail["claim"]>;

/** "Claimed at 9:52. Free again at 11:52." */
export const claimText = (
  { claimedAt, expiresAt, pullRequest }: Claim,
  now: number
): string => {
  const claimed = `Claimed ${momentLabel(claimedAt, now).toLowerCase()}.`;
  if (pullRequest) {
    return `${claimed} It opened a pull request.`;
  }
  return expiresAt === null
    ? claimed
    : `${claimed} Free again at ${format(expiresAt, "H:mm")}.`;
};

function PullRequestLink({ pullRequest }: Pick<Claim, "pullRequest">) {
  if (!pullRequest) {
    return null;
  }
  const label = `Pull request #${pullRequest.number}`;
  return pullRequest.url ? (
    <a
      className="self-start rounded-sm underline-offset-3 hover:underline"
      href={pullRequest.url}
      rel="noopener noreferrer"
      target="_blank"
    >
      <Text as="span" size="label" weight="medium">
        {label}
      </Text>
    </a>
  ) : (
    <Text size="label" weight="medium">
      {label}
    </Text>
  );
}

function ClaimStatus({ claim }: { claim: Claim }) {
  const now = useMinute() ?? claim.claimedAt;
  const progress = leaseProgress(claim, now);
  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-center gap-2.5">
        <span className="bg-graphite text-cream flex size-7 shrink-0 items-center justify-center rounded-sm">
          <TerminalWindowIcon aria-hidden="true" className="size-4" />
        </span>
        <div className="min-w-0">
          <Text
            as="p"
            className="truncate"
            size="label"
            tone="foreground"
            weight="medium"
          >
            {claim.claimedBy}
          </Text>
          <Text as="p" size="caption" tone="muted">
            {claimText(claim, now)}
          </Text>
        </div>
      </div>
      {claim.expiresAt === null ? null : (
        <svg
          aria-hidden="true"
          className="h-1 w-full rounded-full"
          preserveAspectRatio="none"
          viewBox="0 0 100 4"
        >
          <rect className="fill-line" height="4" width="100" />
          <rect className="fill-primary" height="4" width={progress * 100} />
        </svg>
      )}
      <PullRequestLink pullRequest={claim.pullRequest} />
    </div>
  );
}

interface AgentBlockProps {
  isAdmin: boolean;
  request: RequestDetail;
}

/** Who works on it when it is not a person, and how to hand it over. */
export function AgentBlock({ isAdmin, request }: AgentBlockProps) {
  const agent = useAgentPrompt(request);
  const release = useReleaseClaim();
  const { claim, status } = request;
  if (!claim && (status === "completed" || status === "closed")) {
    return null;
  }
  return (
    <PaneBlock
      action={
        claim && isAdmin ? (
          <Button
            aria-label={`Release from ${claim.claimedBy}`}
            onClick={() => release(request._id)}
            size="xs"
            variant="quiet"
          >
            Release
          </Button>
        ) : null
      }
      label="Coding agent"
    >
      {claim ? <ClaimStatus claim={claim} /> : null}
      <AgentMenu agent={agent} />
    </PaneBlock>
  );
}
