"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Text, TextLink } from "@ctrl-ui/react/ui/typography";
import { GitPullRequest, Terminal } from "@phosphor-icons/react";
import { useState } from "react";
import { DestructiveConfirmDialog } from "@/components/ui/destructive-confirm-dialog";
import { RequestTitle } from "@/features/agents/components/work/request-title";
import {
  WorkRow,
  WorkSection,
} from "@/features/agents/components/work/work-section";
import { useReleaseClaim } from "@/features/agents/hooks/use-release-claim";
import type { Claim } from "@/features/agents/lib/agent-work";
import {
  leaseLabel,
  leaseProgress,
  priorityLabel,
} from "@/features/agents/lib/agent-work";
import { useProjectContext } from "@/features/project/components/project-context";
import { useMinute } from "@/hooks/use-minute";
import { clockLabel } from "@/lib/moment-label";

function LeaseMeter({ progress }: { progress: number }) {
  return (
    <span
      aria-hidden="true"
      className="bg-pill h-1 w-30 shrink-0 overflow-hidden rounded-full max-sm:w-16"
    >
      <span
        className="bg-foreground block h-full rounded-full"
        style={{ width: `${progress * 100}%` }}
      />
    </span>
  );
}

function Lease({ claim }: { claim: Claim }) {
  const now = useMinute() ?? claim.claimedAt;
  if (claim.pullRequest) {
    const { number, url } = claim.pullRequest;
    return (
      <span className="flex min-w-0 items-center gap-1.5">
        <GitPullRequest
          aria-hidden="true"
          className="text-success-text size-3.5 shrink-0"
        />
        <Text size="caption" tone="success">
          <TextLink
            className="relative z-1"
            href={url}
            rel="noreferrer"
            target="_blank"
          >
            Pull request #{number}
          </TextLink>{" "}
          open, waiting for review
        </Text>
      </span>
    );
  }
  if (claim.expiresAt === null) {
    return (
      <Text size="caption" tone="muted">
        Held until its pull request closes
      </Text>
    );
  }
  return (
    <span className="flex min-w-0 items-center gap-2.5">
      <LeaseMeter progress={leaseProgress(claim, now)} />
      <Text className="truncate" size="caption" tone="muted">
        {leaseLabel(claim.expiresAt, now)}
      </Text>
    </span>
  );
}

function ClaimRow({
  claim,
  onRelease,
}: {
  claim: Claim;
  onRelease: (() => void) | null;
}) {
  const { orgSlug } = useProjectContext();
  return (
    <WorkRow className="flex flex-col gap-2 px-4 py-3.5">
      <div className="flex items-center gap-2.5">
        <RequestTitle
          feedbackId={claim.feedbackId}
          orgSlug={orgSlug}
          title={claim.title}
        />
        <Text size="caption" tone="muted" weight="medium">
          {priorityLabel(claim.priority)}
        </Text>
      </div>
      <div className="flex min-w-0 items-center gap-2">
        <span className="bg-primary text-primary-foreground flex size-4.5 shrink-0 items-center justify-center rounded-xs">
          <Terminal aria-hidden="true" className="size-2.75" />
        </span>
        <Text
          className="truncate"
          mono
          size="caption"
          title={claim.claimedBy}
          tone="muted"
        >
          {claim.claimedBy}
        </Text>
        <Text className="shrink-0" size="caption" tone="muted">
          since {clockLabel(claim.claimedAt)}
        </Text>
      </div>
      <div className="flex min-h-6 items-center justify-between gap-3">
        <Lease claim={claim} />
        {onRelease ? (
          <span className="relative z-1 -my-1 -me-2 shrink-0">
            <Button
              aria-label={`Release ${claim.title}`}
              onClick={onRelease}
              size="xs"
              variant="ghost"
            >
              Release
            </Button>
          </span>
        ) : null}
      </div>
    </WorkRow>
  );
}

export function ClaimsPanel({ claims }: { claims: readonly Claim[] }) {
  const { isAdmin } = useProjectContext();
  const release = useReleaseClaim();
  const [asked, setAsked] = useState<Claim | null>(null);
  const [isAsking, setIsAsking] = useState(false);

  return (
    <WorkSection
      emptyLine="No agent is working on a request. When one claims the next request in the queue, you see here who has it and until when."
      isEmpty={claims.length === 0}
      note="A claim locks a request for two hours"
      title="Claimed now"
    >
      {claims.map((claim) => (
        <ClaimRow
          claim={claim}
          key={claim.feedbackId}
          onRelease={
            isAdmin
              ? () => {
                  setAsked(claim);
                  setIsAsking(true);
                }
              : null
          }
        />
      ))}
      <DestructiveConfirmDialog
        confirmLabel="Release"
        description={`${asked?.claimedBy ?? "The agent"} loses the lock and the request goes back to the stage it had, so the next agent can take it. Nobody is told, so stop the agent first if it still runs.`}
        onConfirm={() => asked && release(asked.feedbackId)}
        onOpenChange={setIsAsking}
        open={isAsking}
        title={`Release ${asked?.title ?? "this request"}?`}
      />
    </WorkSection>
  );
}
