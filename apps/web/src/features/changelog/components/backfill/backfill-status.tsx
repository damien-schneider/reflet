"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import {
  Progress,
  ProgressIndicator,
  ProgressTrack,
} from "@ctrl-ui/react/ui/progress";
import { Text } from "@ctrl-ui/react/ui/typography";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { GITHUB_FAILURE_TEXT } from "@reflet/backend/convex/integrations/github/github_failure";
import { Notice } from "@/components/state/notice";
import { useBackfill } from "@/features/changelog/hooks/backfill/use-backfill";
import {
  jobPhase,
  jobProgress,
  jobResult,
} from "@/features/changelog/lib/backfill/backfill-job";

/** One line over the releases while the past ones come in, and how it went. */
export function BackfillStatus({
  organizationId,
}: {
  organizationId: Id<"organizations">;
}) {
  const { cancel, dismiss, isBusy, job } = useBackfill(organizationId);
  if (!job) {
    return null;
  }
  const phase = jobPhase(job);
  if (phase === "cancelled") {
    return null;
  }
  if (phase === "running") {
    const { percent, text } = jobProgress(job);
    return (
      <section
        aria-label="Bringing in past releases"
        className="bg-card shadow-raised flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl py-2 ps-4 pe-2"
      >
        <Text as="p" role="status" size="label" weight="medium">
          {text}
        </Text>
        <Progress
          aria-label="Past releases written"
          className="min-w-32 flex-1"
          value={percent}
        >
          <ProgressTrack>
            <ProgressIndicator />
          </ProgressTrack>
        </Progress>
        <Button
          disabled={isBusy}
          focusableWhenDisabled
          onClick={cancel}
          variant="ghost"
        >
          Cancel
        </Button>
      </section>
    );
  }
  return (
    <Notice
      action={
        <Button
          disabled={isBusy}
          focusableWhenDisabled
          onClick={dismiss}
          variant="surface"
        >
          Done
        </Button>
      }
      tone={phase === "failed" ? "error" : "neutral"}
    >
      {phase === "failed"
        ? `Couldn’t bring in your past releases. ${GITHUB_FAILURE_TEXT[job.error ?? "unknown"]}`
        : jobResult(job)}
    </Notice>
  );
}
