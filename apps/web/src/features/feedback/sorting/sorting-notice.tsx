"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { Notice } from "@/components/state/notice";
import { useSortRequests } from "@/features/feedback/sorting/use-sort-requests";
import type { RequestWorkspace } from "@/features/feedback/workspace/types";
import { useSideQuery } from "@/hooks/use-side-query";
import { countOf } from "@/lib/count-words";

type SortingJob = NonNullable<
  FunctionReturnType<typeof api.feedback.auto_tagging.getActiveJob>
>;

const requests = (count: number) => countOf(count, "request");

const resultText = ({ failedItems, successfulItems }: SortingJob): string => {
  if (failedItems === 0) {
    return `Sorted ${requests(successfulItems)}. Check the tags where you disagree.`;
  }
  return successfulItems === 0
    ? `Couldn’t sort ${requests(failedItems)}. Nothing has changed.`
    : `Sorted ${requests(successfulItems)}. ${requests(failedItems)} didn’t work.`;
};

interface SortingNoticeProps {
  workspaceId: RequestWorkspace["id"];
}

/** How far a run over many requests is, then what came out of it. */
export function SortingNotice({ workspaceId }: SortingNoticeProps) {
  const { data: job } = useSideQuery(api.feedback.auto_tagging.getActiveJob, {
    organizationId: workspaceId,
  });
  const dismiss = useMutation(api.feedback.auto_tagging_jobs.dismissJob);
  const sortRequests = useSortRequests(workspaceId);
  if (!job) {
    return null;
  }
  if (job.status === "pending" || job.status === "processing") {
    const done = Math.min(job.processedItems, job.totalItems);
    return (
      <div role="status">
        <Notice>
          Reflet is sorting your requests, {done} of {job.totalItems} done. You
          can keep working.
        </Notice>
      </div>
    );
  }
  const hasFailures = job.failedItems > 0;
  return (
    <Notice
      action={
        <Button
          onClick={() =>
            hasFailures
              ? sortRequests("untriaged")
              : dismiss({ jobId: job._id })
          }
          size="sm"
          variant="surface"
        >
          {hasFailures ? "Try again" : "Done"}
        </Button>
      }
      tone={hasFailures ? "error" : "neutral"}
    >
      {resultText(job)}
    </Notice>
  );
}
