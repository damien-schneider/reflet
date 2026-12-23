"use client";

import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import { CheckCircleIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { EmptyState } from "@/components/state/empty-state";
import { ReadOnlyNotice } from "@/components/state/read-only-notice";
import { PAGE_NAMES } from "@/features/dashboard/lib/navigation/page-names";
import { repliesOnApproval } from "@/features/feedback/actions/replies-going-public";
import { AlsoWaiting } from "@/features/feedback/review/also-waiting";
import { ApproveAll } from "@/features/feedback/review/queue/approve-all";
import { GoOn } from "@/features/feedback/review/queue/go-on";
import { ReviewAnswers } from "@/features/feedback/review/review-answers";
import { ReviewCard } from "@/features/feedback/review/review-card";
import type { PendingRequest } from "@/features/feedback/review/review-reason";
import { WHY_IT_LEFT } from "@/features/feedback/review/review-reason";
import { ReviewSkeleton } from "@/features/feedback/review/review-skeleton";
import { useReviewQueue } from "@/features/feedback/review/use-review-queue";
import { Pager, usePagerKeys } from "@/features/feedback/workspace/pager";
import {
  membersHref,
  requestDefaultsHref,
  requestsHref,
} from "@/features/feedback/workspace/request-links";
import { RequestsSubpage } from "@/features/feedback/workspace/requests-subpage";
import { REVIEW_SHORTCUTS } from "@/features/feedback/workspace/shortcut-lists";
import type { RequestWorkspace } from "@/features/feedback/workspace/types";
import { WorkspaceGate } from "@/features/feedback/workspace/workspace-gate";
import { usePageShortcuts } from "@/hooks/use-page-shortcuts";
import { countOf, wordFor } from "@/lib/count-words";

const CRUMB = PAGE_NAMES["/feedback/review"];
const TITLE = "Should people see this?";

const summaryText = (
  count: number,
  { isPublic }: Pick<RequestWorkspace, "isPublic">
): string =>
  count === 0
    ? "Nothing else waits for approval."
    : `${countOf(count, "request waits", "requests wait")} for approval. Only your team sees ${wordFor(count, "it", "them")}${isPublic ? " until then" : ""}.`;

function NothingWaits({ workspace }: { workspace: RequestWorkspace }) {
  const { approvesFirst, isAdmin, slug } = workspace;
  return (
    <EmptyState
      action={
        <ButtonLink
          render={<Link href={requestsHref(slug)} />}
          variant="surface"
        >
          See all requests
        </ButtonLink>
      }
      description={
        approvesFirst
          ? "New requests from outside your team land here first."
          : "New requests don’t wait for approval. The ones that look like spam land here."
      }
      icon={<CheckCircleIcon aria-hidden="true" />}
      title="Nothing waits for approval"
    >
      {isAdmin && !approvesFirst ? (
        <ButtonLink
          render={<Link href={requestDefaultsHref(slug)} />}
          variant="link"
        >
          Approve every request first
        </ButtonLink>
      ) : null}
    </EmptyState>
  );
}

function WhatHappens({ isPublic }: Pick<RequestWorkspace, "isPublic">) {
  return (
    <Text as="p" className="text-pretty" size="caption" tone="muted">
      {isPublic
        ? "Approved requests go on your portal, where people can vote. "
        : "Your portal is private, so an approved request is ready but not public yet. "}
      Private ones stay with your team. Rejected ones wait in the trash for 30
      days. Nobody gets an email about it.
    </Text>
  );
}

type ReviewQueue = ReturnType<typeof useReviewQueue>;

function QueueActions({
  queue,
  workspace,
}: Pick<CurrentRequestProps, "queue" | "workspace">) {
  const { canAnswer, hasLeft, index, waiting = [] } = queue;
  const others = hasLeft ? waiting.length : waiting.length - 1;
  return (
    <>
      {canAnswer ? (
        <ApproveAll
          isApproving={queue.isApproving}
          isPublic={workspace.isPublic}
          onApprove={queue.approveAll}
          waiting={waiting}
        />
      ) : null}
      {others > 0 ? (
        <Pager
          goNext={queue.goNext}
          goPrevious={queue.goPrevious}
          kind="queue"
          noun="request"
          text={
            hasLeft
              ? `${waiting.length} waiting`
              : `${index + 1} of ${waiting.length}`
          }
        />
      ) : null}
    </>
  );
}

interface CurrentRequestProps {
  current: PendingRequest;
  queue: ReviewQueue;
  workspace: RequestWorkspace;
}

/** The request on screen, with its answers or, once it left, the way on. */
function CurrentRequest({ current, queue, workspace }: CurrentRequestProps) {
  const { canAnswer, hasLeft, waiting } = queue;
  const answers = canAnswer ? (
    <ReviewAnswers
      onAnswer={queue.answerCurrent}
      replies={repliesOnApproval(current, workspace)}
    />
  ) : null;
  return (
    <>
      <ReviewCard
        answers={
          hasLeft ? (
            <GoOn isDone={waiting?.length === 0} onGoOn={queue.goNext} />
          ) : (
            answers
          )
        }
        hasLeft={hasLeft}
        request={current}
        workspace={workspace}
      />
      {canAnswer && !hasLeft ? (
        <WhatHappens isPublic={workspace.isPublic} />
      ) : null}
      <p className="sr-only" role="status">
        {hasLeft
          ? `“${current.title}” no longer waits for approval. ${WHY_IT_LEFT}`
          : `Showing ${current.title}`}
      </p>
    </>
  );
}

function Review({ workspace }: { workspace: RequestWorkspace }) {
  const queue = useReviewQueue(workspace);
  const { current, waiting } = queue;
  const { isAdmin, slug } = workspace;
  usePagerKeys(queue);
  usePageShortcuts(REVIEW_SHORTCUTS[isAdmin ? "admin" : "member"]);
  if (!waiting) {
    return <ReviewLoading slug={slug} />;
  }
  if (!current) {
    return (
      <RequestsSubpage crumb={CRUMB} slug={slug} title={CRUMB}>
        <NothingWaits workspace={workspace} />
      </RequestsSubpage>
    );
  }
  return (
    <RequestsSubpage
      actions={<QueueActions queue={queue} workspace={workspace} />}
      crumb={CRUMB}
      slug={slug}
      summary={summaryText(waiting.length, workspace)}
      title={TITLE}
      viewportRef={queue.viewportRef}
      width="reading"
    >
      <div className="flex flex-col gap-4">
        {queue.canAnswer ? null : (
          <ReadOnlyNotice
            membersHref={membersHref(slug)}
            toDo="approve requests"
          />
        )}
        <CurrentRequest current={current} queue={queue} workspace={workspace} />
        <div className="pt-4">
          <AlsoWaiting
            onOpen={queue.goTo}
            requests={waiting.filter(({ _id }) => _id !== current._id)}
            slug={slug}
          />
        </div>
      </div>
    </RequestsSubpage>
  );
}

function ReviewLoading({ slug }: { slug: string }) {
  return (
    <RequestsSubpage
      crumb={CRUMB}
      slug={slug}
      summary={null}
      title={TITLE}
      width="reading"
    >
      <ReviewSkeleton />
    </RequestsSubpage>
  );
}

/** Requests that nobody outside sees yet, one question at a time. */
export function ReviewPage({ slug }: { slug: string }) {
  return (
    <WorkspaceGate loading={<ReviewLoading slug={slug} />} slug={slug}>
      {(workspace) => <Review workspace={workspace} />}
    </WorkspaceGate>
  );
}
