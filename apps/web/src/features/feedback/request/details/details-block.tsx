"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import {
  clarificationValue,
  PRIORITY_LABELS,
  publicationState,
} from "@reflet/backend/convex/feedback/property_values";
import {
  AUDIENCE_CHOICES,
  AUDIENCE_LABELS,
  useChangeAudience,
} from "@/features/feedback/actions/use-change-audience";
import { WithRepliesGoingPublic } from "@/features/feedback/properties/with-replies-going-public";
import { PaneBlock } from "@/features/feedback/request/answer/pane-block";
import { DetailRow } from "@/features/feedback/request/details/detail-row";
import { ChoiceRow } from "@/features/feedback/request/details/rows/choice-row";
import { DueRow } from "@/features/feedback/request/details/rows/due-row";
import { EffortRow } from "@/features/feedback/request/details/rows/effort-row";
import { TagsRow } from "@/features/feedback/request/details/rows/tags-row";
import { useChangeDetails } from "@/features/feedback/request/details/use-change-details";
import {
  sortedText,
  useSortAgain,
} from "@/features/feedback/request/details/use-sort-again";
import { firstNameOf } from "@/features/feedback/workspace/request-person";
import type {
  RequestDetail,
  RequestWorkspace,
} from "@/features/feedback/workspace/types";

interface DetailsBlockProps {
  /** Opens the sheet that says how Reflet came to its answers. */
  onOpenSorting: () => void;
  request: RequestDetail;
  workspace: RequestWorkspace;
}

type RowProps = Pick<DetailsBlockProps, "request"> & { isAdmin: boolean };

const PRIORITIES = ["critical", "high", "medium", "low", "none"] as const;

function PriorityRow({ isAdmin, request }: RowProps) {
  const change = useChangeDetails(request._id);
  const priority = request.priority ?? "none";
  return (
    <ChoiceRow
      choices={PRIORITIES.map((value) => ({
        label: value === "none" ? "No priority" : PRIORITY_LABELS[value],
        value,
      }))}
      isAdmin={isAdmin}
      isEmpty={priority === "none"}
      label="Priority"
      onChange={(value) =>
        change(value === "none" ? { clearPriority: true } : { priority: value })
      }
      text={priority === "none" ? "Not set" : PRIORITY_LABELS[priority]}
      value={priority}
    />
  );
}

/** Whether the team knows enough to start, or has to ask first. */
function ClarityRow({ isAdmin, request }: RowProps) {
  const change = useChangeDetails(request._id);
  const { origin, value } = clarificationValue(request);
  const ask = `Ask ${firstNameOf(request.author) ?? "them"} for more`;
  if (origin === "unset" && !isAdmin) {
    return null;
  }
  return (
    <ChoiceRow
      choices={[
        { label: "Clear enough", value: "clear" },
        { label: ask, value: "ask" },
      ]}
      isAdmin={isAdmin}
      isEmpty={origin === "unset"}
      label="Clarity"
      onChange={(next) => change({ needsClarification: next === "ask" })}
      text={value ? ask : "Clear enough"}
      value={value ? "ask" : "clear"}
    />
  );
}

function AudienceRow({
  request,
  workspace,
}: Pick<DetailsBlockProps, "request" | "workspace">) {
  const changeAudience = useChangeAudience();
  const state = publicationState(request);
  return (
    <ChoiceRow
      choices={AUDIENCE_CHOICES.map((value) => ({
        label:
          value === "approved" ? (
            <WithRepliesGoingPublic requests={[request]} workspace={workspace}>
              {AUDIENCE_LABELS[value]}
            </WithRepliesGoingPublic>
          ) : (
            AUDIENCE_LABELS[value]
          ),
        value,
      }))}
      isAdmin={workspace.isAdmin}
      label="Visible to"
      onChange={(next) => changeAudience([request], next)}
      text={AUDIENCE_LABELS[state]}
      value={state === "rejected" ? "pending" : state}
    />
  );
}

function GithubRow({ request }: Pick<RowProps, "request">) {
  const { githubHtmlUrl, githubIssueNumber } = request;
  if (!(githubHtmlUrl && githubIssueNumber)) {
    return null;
  }
  return (
    <DetailRow label="GitHub">
      <a
        className="rounded-sm underline-offset-3 hover:underline"
        href={githubHtmlUrl}
        rel="noopener noreferrer"
        target="_blank"
      >
        Issue #{githubIssueNumber}
      </a>
    </DetailRow>
  );
}

function SortedLine({
  onOpenSorting,
  request,
}: Pick<DetailsBlockProps, "onOpenSorting" | "request">) {
  const text = sortedText(request.triage);
  return text ? (
    <Button
      aria-haspopup="dialog"
      aria-label={`${text}. See how.`}
      className="self-start"
      onClick={onOpenSorting}
      size="xs"
      variant="link"
    >
      <Text as="span" size="caption" suppressHydrationWarning tone="muted">
        {text}
      </Text>
    </Button>
  ) : null;
}

/** What the request is about and how the team plans it. Quiet on purpose. */
export function DetailsBlock({
  onOpenSorting,
  request,
  workspace,
}: DetailsBlockProps) {
  const { isAdmin } = workspace;
  const change = useChangeDetails(request._id);
  const { isSorting, sortAgain } = useSortAgain(request);
  const row = { isAdmin, request };
  return (
    <PaneBlock
      action={
        isAdmin ? (
          <Button
            disabled={isSorting}
            focusableWhenDisabled
            onClick={sortAgain}
            size="xs"
            variant="quiet"
          >
            Sort again
          </Button>
        ) : null
      }
      label="Details"
    >
      <dl className="flex flex-col gap-1.5">
        <TagsRow request={request} workspace={workspace} />
        <PriorityRow {...row} />
        <EffortRow isAdmin={isAdmin} onChange={change} request={request} />
        <DueRow
          deadline={request.deadline}
          isAdmin={isAdmin}
          isDone={request.status === "completed" || request.status === "closed"}
          onChange={change}
        />
        <AudienceRow request={request} workspace={workspace} />
        <ClarityRow {...row} />
        <GithubRow request={request} />
      </dl>
      <SortedLine onOpenSorting={onOpenSorting} request={request} />
    </PaneBlock>
  );
}
