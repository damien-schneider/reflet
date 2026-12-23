"use client";

import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { GitMergeIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import type { ReactNode } from "react";
import { EmptyState } from "@/components/state/empty-state";
import { PAGE_NAMES } from "@/features/dashboard/lib/navigation/page-names";
import { ChooseOther } from "@/features/feedback/compare/choose-other";
import { CompareSkeleton } from "@/features/feedback/compare/compare-skeleton";
import { ComparePair } from "@/features/feedback/compare/pair/compare-pair";
import { RecentMerges } from "@/features/feedback/compare/recent-merges";
import type { CompareState } from "@/features/feedback/compare/use-comparison";
import { useComparison } from "@/features/feedback/compare/use-comparison";
import { Pager, usePagerKeys } from "@/features/feedback/workspace/pager";
import {
  compareHref,
  requestHref,
  requestsHref,
} from "@/features/feedback/workspace/request-links";
import { RequestsSubpage } from "@/features/feedback/workspace/requests-subpage";
import { COMPARE_SHORTCUTS } from "@/features/feedback/workspace/shortcut-lists";
import type { RequestWorkspace } from "@/features/feedback/workspace/types";
import { WorkspaceGate } from "@/features/feedback/workspace/workspace-gate";
import { usePageShortcuts } from "@/hooks/use-page-shortcuts";
import { countOf } from "@/lib/count-words";

const TITLE = "Are these the same request?";

const pairsText = (total: number): string =>
  countOf(total, "pair that reads alike", "pairs that read alike");

const summaryText = ({
  hasLeft,
  otherCount,
  position,
}: CompareState): string => {
  if (hasLeft) {
    return otherCount > 0
      ? `Reflet found ${countOf(otherCount, "other pair that reads alike", "other pairs that read alike")}.`
      : "No other two requests read alike right now.";
  }
  const choice = "Merge one into the other, or keep them apart.";
  return position
    ? `Reflet found ${pairsText(position.total)}. ${choice}`
    : choice;
};

function PairPager({ goNext, goPrevious, position }: CompareState) {
  usePagerKeys({ goNext, goPrevious });
  usePageShortcuts(COMPARE_SHORTCUTS);
  return position && position.total > 1 ? (
    <Pager
      goNext={goNext}
      goPrevious={goPrevious}
      kind="queue"
      noun="pair"
      text={`${position.index} of ${position.total} pairs`}
    />
  ) : null;
}

function NothingToCompare({
  children,
  isAsked,
  workspace,
}: {
  children: ReactNode;
  isAsked: boolean;
  workspace: RequestWorkspace;
}) {
  const { isAdmin, slug } = workspace;
  const byHand = isAdmin
    ? "To merge two yourself, open one and choose Merge a duplicate."
    : undefined;
  return (
    <RequestsSubpage
      crumb={PAGE_NAMES["/feedback/duplicates"]}
      slug={slug}
      title="Similar requests"
    >
      <EmptyState
        action={
          <ButtonLink
            render={
              <Link href={isAsked ? compareHref(slug) : requestsHref(slug)} />
            }
            variant="surface"
          >
            {isAsked ? "See the similar requests" : "See all requests"}
          </ButtonLink>
        }
        description={
          isAsked ? "One of them is gone, or they are merged already." : byHand
        }
        icon={<GitMergeIcon aria-hidden="true" />}
        title={
          isAsked
            ? "These two can’t be compared"
            : "No two requests read alike right now"
        }
      />
      {children}
    </RequestsSubpage>
  );
}

function CompareTwo({ workspace }: { workspace: RequestWorkspace }) {
  const router = useRouter();
  const pickedId = useSearchParams().get("a");
  const state = useComparison(workspace);
  const { comparison, goOn, isInQueue, pairKey } = state;
  const { slug } = workspace;
  const history = <RecentMerges workspace={workspace} />;
  if (comparison === null) {
    return (
      <NothingToCompare isAsked={pickedId !== null} workspace={workspace}>
        {history}
      </NothingToCompare>
    );
  }
  return (
    <RequestsSubpage
      actions={<PairPager {...state} />}
      crumb={PAGE_NAMES["/feedback/duplicates"]}
      slug={slug}
      summary={comparison ? summaryText(state) : null}
      title={TITLE}
    >
      {comparison ? (
        <ComparePair
          comparison={comparison}
          goOn={goOn}
          hasLeft={state.hasLeft}
          key={pairKey}
          onAnswering={state.onAnswering}
          onSettled={(staysId, answer) => {
            if (isInQueue) {
              goOn();
              return;
            }
            router.replace(
              requestHref(
                slug,
                answer === "merge" ? staysId : (pickedId ?? staysId)
              )
            );
          }}
          otherCount={state.otherCount}
          workspace={workspace}
        />
      ) : (
        <CompareSkeleton />
      )}
      {comparison ? history : null}
    </RequestsSubpage>
  );
}

function CompareContent({ workspace }: { workspace: RequestWorkspace }) {
  const params = useSearchParams();
  const firstParam = params.get("a");
  return firstParam && !params.get("b") ? (
    <ChooseOther param={firstParam} workspace={workspace} />
  ) : (
    <CompareTwo workspace={workspace} />
  );
}

/** Two requests that may be one, side by side. */
export function ComparePage({ slug }: { slug: string }) {
  return (
    <WorkspaceGate
      loading={
        <RequestsSubpage
          crumb={PAGE_NAMES["/feedback/duplicates"]}
          slug={slug}
          summary={null}
          title={TITLE}
        >
          <CompareSkeleton />
        </RequestsSubpage>
      }
      slug={slug}
    >
      {(workspace) => <CompareContent workspace={workspace} />}
    </WorkspaceGate>
  );
}
