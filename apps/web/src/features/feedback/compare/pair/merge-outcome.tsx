"use client";

import { Skeleton } from "@ctrl-ui/react/ui/skeleton";
import { Text } from "@ctrl-ui/react/ui/typography";
import {
  BellIcon,
  ClockCounterClockwiseIcon,
  EyeSlashIcon,
} from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import type { ReactNode } from "react";
import { StageIcon } from "@/components/request/stage/stage-icon";
import { votesText } from "@/components/request/vote/format-count";
import { LiftArrow } from "@/components/request/vote/lift-arrow";
import type { MergeDirection } from "@/features/feedback/compare/pair/merge-direction";
import {
  audienceLine,
  followersLine,
  historyLine,
  votesLine,
} from "@/features/feedback/compare/pair/outcome-lines";
import type { RequestWorkspace } from "@/features/feedback/workspace/types";

function OutcomeRow({
  children,
  icon,
}: {
  children: ReactNode;
  icon: ReactNode;
}) {
  return (
    <li className="text-muted-foreground flex gap-2.5">
      <span className="flex h-5 shrink-0 items-center">{icon}</span>
      {children}
    </li>
  );
}

function OutcomeText({ text }: { text: string | undefined }) {
  return text === undefined ? (
    <span className="flex h-5 items-center">
      <Skeleton className="h-3 w-64 max-w-full" />
    </span>
  ) : (
    <Text size="label" tone="muted">
      {text}
    </Text>
  );
}

function Separator() {
  return (
    <span aria-hidden="true" className="text-faint">
      ·
    </span>
  );
}

interface MergeOutcomeProps extends MergeDirection {
  workspace: RequestWorkspace;
}

/** What the kept request looks like afterwards, before anybody decides. */
export function MergeOutcome({ moves, stays, workspace }: MergeOutcomeProps) {
  const preview = useQuery(api.duplicates.compare.previewMerge, {
    sourceFeedbackId: moves._id,
    targetFeedbackId: stays._id,
  });
  const audience = audienceLine(stays, workspace);
  const iconClass = "size-4";
  return (
    <section
      aria-label="After merging"
      aria-live="polite"
      className="flex flex-col gap-3 px-6 pt-1 max-md:px-0"
    >
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <Text as="span" weight="semibold">
          After merging
        </Text>
        <Text as="span" className="min-w-0 break-words" weight="medium">
          {stays.title}
        </Text>
        <Separator />
        <StageIcon
          label={stays.organizationStatus?.name}
          status={stays.status}
        />
        {preview ? (
          <>
            <Separator />
            <Text as="span" numeric>
              {votesText(preview.resultVotes)}
            </Text>
          </>
        ) : null}
      </div>
      <ul className="flex flex-col gap-2.5">
        {audience ? (
          <OutcomeRow
            icon={<EyeSlashIcon aria-hidden="true" className={iconClass} />}
          >
            <OutcomeText text={audience} />
          </OutcomeRow>
        ) : null}
        <OutcomeRow icon={<LiftArrow className={iconClass} isVoted={false} />}>
          <OutcomeText text={preview ? votesLine(preview) : undefined} />
        </OutcomeRow>
        <OutcomeRow
          icon={<BellIcon aria-hidden="true" className={iconClass} />}
        >
          <OutcomeText
            text={preview ? followersLine(preview.followersMoving) : undefined}
          />
        </OutcomeRow>
        <OutcomeRow
          icon={
            <ClockCounterClockwiseIcon
              aria-hidden="true"
              className={iconClass}
            />
          }
        >
          <OutcomeText
            text={preview ? historyLine(moves, preview) : undefined}
          />
        </OutcomeRow>
      </ul>
    </section>
  );
}
