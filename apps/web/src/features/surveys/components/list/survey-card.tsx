"use client";

import { Badge } from "@ctrl-ui/react/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@ctrl-ui/react/ui/dropdown-menu";
import type { Icon } from "@phosphor-icons/react";
import {
  ArrowCounterClockwise,
  ChatCircleText,
  CopySimple,
  DotsThreeVertical,
  Lightning,
  LinkSimple,
  ListNumbers,
  Pause,
  Play,
  Trash,
  XCircle,
} from "@phosphor-icons/react";
import type { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import type { FunctionReturnType } from "convex/server";
import { format, formatDistanceToNow } from "date-fns";
import Link from "next/link";
import { useState } from "react";
import { DestructiveConfirmDialog } from "@/components/ui/destructive-confirm-dialog";
import { SurveyStatusBadge } from "@/features/surveys/components/survey-status-badge";
import { TRIGGER_LABELS } from "@/features/surveys/lib/constants";
import { STATUS_TRANSITIONS } from "@/features/surveys/lib/survey-status";
import type { SurveyStatus } from "@/store/surveys";

const percentFormat = new Intl.NumberFormat(undefined, {
  maximumFractionDigits: 0,
  style: "percent",
});

export type SurveyListItem = FunctionReturnType<
  typeof api.surveys.queries.list
>[number];

export interface SurveyCardActions {
  onDelete: (surveyId: Id<"surveys">) => void;
  onDuplicate: (surveyId: Id<"surveys">) => void;
  onStatusChange: (surveyId: Id<"surveys">, status: SurveyStatus) => void;
}

interface SurveyCardProps {
  /** Admin-only actions; members get none. */
  actions?: SurveyCardActions;
  orgSlug: string;
  survey: SurveyListItem;
}

const TRANSITION_ICONS: Record<SurveyStatus, Icon> = {
  active: Play,
  closed: XCircle,
  draft: ArrowCounterClockwise,
  paused: Pause,
};

export function SurveyCard({ actions, orgSlug, survey }: SurveyCardProps) {
  return (
    <div className="bg-card hover:bg-accent/50 relative rounded-xl border p-4">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-center gap-2">
            <Link
              className="truncate font-medium after:absolute after:inset-0 after:rounded-[inherit]"
              href={`/dashboard/${orgSlug}/surveys/${survey._id}`}
              title={survey.title}
            >
              {survey.title}
            </Link>
            <SurveyStatusBadge size="sm" survey={survey} />
            {survey.linkEnabled ? (
              <Badge className="shrink-0" color="blue" size="sm">
                <LinkSimple aria-hidden />
                Link
              </Badge>
            ) : null}
          </div>
          {survey.description ? (
            <p className="text-muted-foreground mt-1 line-clamp-2 text-sm text-pretty">
              {survey.description}
            </p>
          ) : null}
          <div className="text-muted-foreground mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs tabular-nums">
            <span className="flex items-center gap-1">
              <Lightning aria-hidden className="size-3" />
              {TRIGGER_LABELS[survey.triggerType]}
            </span>
            <span className="flex items-center gap-1">
              <ListNumbers aria-hidden className="size-3" />
              {survey.questionCount}{" "}
              {survey.questionCount === 1 ? "question" : "questions"}
            </span>
            <span className="flex items-center gap-1">
              <ChatCircleText aria-hidden className="size-3" />
              {survey.responseCount}{" "}
              {survey.responseCount === 1 ? "response" : "responses"}
            </span>
            {survey.responseCount > 0 ? (
              <span>
                {percentFormat.format(
                  survey.completedCount / survey.responseCount
                )}{" "}
                completed
              </span>
            ) : null}
            <time
              dateTime={new Date(survey.createdAt).toISOString()}
              title={format(survey.createdAt, "PPPp")}
            >
              Created{" "}
              {formatDistanceToNow(survey.createdAt, { addSuffix: true })}
            </time>
          </div>
        </div>
        {actions ? (
          <SurveyActionsMenu actions={actions} survey={survey} />
        ) : null}
      </div>
    </div>
  );
}

function SurveyActionsMenu({
  actions,
  survey,
}: {
  actions: SurveyCardActions;
  survey: SurveyListItem;
}) {
  const [confirmDelete, setConfirmDelete] = useState(false);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label={`Actions for ${survey.title}`}
          className="relative"
          iconOnly
          variant="ghost"
        >
          <DotsThreeVertical aria-hidden className="size-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {STATUS_TRANSITIONS[survey.status].map(({ label, target }) => {
            const TransitionIcon = TRANSITION_ICONS[target];
            return (
              <DropdownMenuItem
                key={target}
                onClick={() => actions.onStatusChange(survey._id, target)}
              >
                <TransitionIcon aria-hidden className="size-4" />
                {label}
              </DropdownMenuItem>
            );
          })}
          <DropdownMenuItem onClick={() => actions.onDuplicate(survey._id)}>
            <CopySimple aria-hidden className="size-4" />
            Duplicate
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onClick={() => setConfirmDelete(true)}
            tone="danger"
          >
            <Trash aria-hidden className="size-4" />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <DestructiveConfirmDialog
        confirmLabel="Delete survey"
        description="Its questions and all collected responses will be deleted. This can’t be undone."
        onConfirm={() => actions.onDelete(survey._id)}
        onOpenChange={setConfirmDelete}
        open={confirmDelete}
        title={`Delete “${survey.title}”?`}
      />
    </>
  );
}
