"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { VOTE_FAILED_MESSAGE } from "@/features/feedback/components/feedback-board/use-optimistic-votes";
import type { FeedbackPropertiesLayout } from "@/features/feedback/components/properties/presentation/property-row";
import { PropertyRow } from "@/features/feedback/components/properties/presentation/property-row";
import type { FeedbackDetail } from "@/features/feedback/components/properties/property-types";
import { PublicationProperty } from "@/features/feedback/components/properties/publication-property";
import { useAuthGuard } from "@/hooks/use-auth-guard";
import { AiAnalysisDisplay } from "./ai-analysis-display";
import { AssigneeDisplay } from "./assignee-display";
import { DeadlineDisplay } from "./deadline-display";
import { FeedbackDetailActions } from "./feedback-detail-actions";
import { StatusDisplay } from "./status-display";
import { TagDisplay } from "./tag-display";
import { VoteButtons } from "./vote-buttons";

interface RowProps {
  feedback: FeedbackDetail;
  isAdmin: boolean;
  layout: FeedbackPropertiesLayout;
}

type FeedbackRowProps = Pick<RowProps, "feedback" | "layout">;

function VotesRow({ feedback, layout }: FeedbackRowProps) {
  const { guard: authGuard, isAuthenticated } = useAuthGuard({
    message: "Sign in to vote on this feedback",
  });
  const toggleVote = useMutation(api.feedback.votes.toggle);

  const handleVote = async (voteType: "upvote" | "downvote") => {
    if (!isAuthenticated) {
      authGuard(() => undefined);
      return;
    }
    try {
      await toggleVote({ feedbackId: feedback._id, voteType });
    } catch {
      toast.error(VOTE_FAILED_MESSAGE);
    }
  };

  return (
    <PropertyRow label="Votes" layout={layout}>
      <VoteButtons
        onVote={handleVote}
        userVoteType={feedback.userVoteType}
        voteCount={feedback.voteCount}
      />
    </PropertyRow>
  );
}

function StatusRow({ feedback, layout }: FeedbackRowProps) {
  const organizationStatuses = useQuery(api.organizations.statuses.list, {
    organizationId: feedback.organizationId,
  });
  const updateStatus = useMutation(
    api.feedback.triage_actions.updateOrganizationStatus
  );

  const handleStatusChange = async (
    statusId: Id<"organizationStatuses"> | null
  ) => {
    if (statusId) {
      await updateStatus({
        feedbackId: feedback._id,
        organizationStatusId: statusId,
      });
    }
  };

  return (
    <PropertyRow label="Status" layout={layout}>
      <StatusDisplay
        currentStatus={feedback.organizationStatus ?? undefined}
        isAdmin={feedback.isMember}
        onStatusChange={handleStatusChange}
        organizationStatuses={organizationStatuses}
        statusId={feedback.organizationStatusId}
      />
    </PropertyRow>
  );
}

function TagsRow({ feedback, isAdmin, layout }: RowProps) {
  const availableTags = useQuery(
    api.feedback.tags.list,
    isAdmin ? { organizationId: feedback.organizationId } : "skip"
  );
  const addTag = useMutation(api.feedback.tag_mutations.addToFeedback);
  const removeTag = useMutation(api.feedback.tag_mutations.removeFromFeedback);
  const validTags = (feedback.tags ?? []).filter(
    (t): t is NonNullable<typeof t> => t !== null
  );

  const handleToggleTag = async (
    tagId: Id<"tags">,
    isCurrentlyApplied: boolean
  ) => {
    const toggleTag = isCurrentlyApplied ? removeTag : addTag;
    await toggleTag({ feedbackId: feedback._id, tagId });
  };

  return (
    <PropertyRow label="Tags" layout={layout}>
      <TagDisplay
        availableTags={availableTags}
        feedbackTagIds={new Set(validTags.map((t) => t._id))}
        isAdmin={isAdmin}
        onToggleTag={handleToggleTag}
        validTags={validTags}
      />
    </PropertyRow>
  );
}

function AssigneeRow({ feedback, isAdmin, layout }: RowProps) {
  const members = useQuery(
    api.organizations.members.list,
    isAdmin ? { organizationId: feedback.organizationId } : "skip"
  );
  const assignFeedback = useMutation(api.feedback.triage_actions.assign);

  const handleAssigneeChange = async (assigneeId: string) => {
    await assignFeedback({
      assigneeId: assigneeId === "unassigned" ? undefined : assigneeId,
      feedbackId: feedback._id,
    });
  };

  return (
    <PropertyRow label="Assignee" layout={layout}>
      <AssigneeDisplay
        assignee={feedback.assignee}
        isAdmin={isAdmin}
        members={members}
        onAssigneeChange={handleAssigneeChange}
      />
    </PropertyRow>
  );
}

function DeadlineRow({ feedback, layout }: FeedbackRowProps) {
  const updateAnalysis = useMutation(
    api.feedback.triage_actions.updateAnalysis
  );
  const [isOpen, setIsOpen] = useState(false);

  const handleChange = async (date: Date) => {
    await updateAnalysis({
      deadline: date.getTime(),
      feedbackId: feedback._id,
    });
    setIsOpen(false);
  };

  const handleClear = async () => {
    await updateAnalysis({ clearDeadline: true, feedbackId: feedback._id });
    setIsOpen(false);
  };

  return (
    <PropertyRow label="Deadline" layout={layout}>
      <DeadlineDisplay
        deadline={feedback.deadline}
        isOpen={isOpen}
        onChange={handleChange}
        onClear={handleClear}
        onOpenChange={setIsOpen}
      />
    </PropertyRow>
  );
}

function FeedbackProperties({ feedback, isAdmin, layout }: RowProps) {
  return (
    <div className={layout === "panel" ? "grid" : "contents"}>
      <VotesRow feedback={feedback} layout={layout} />
      {feedback.isMember && (
        <PropertyRow label="Publication" layout={layout}>
          <PublicationProperty
            editable={isAdmin}
            feedbackId={feedback._id}
            publication={{
              ...feedback,
              organizationIsPublic: feedback.organization.isPublic,
            }}
          />
        </PropertyRow>
      )}
      <StatusRow feedback={feedback} layout={layout} />
      <TagsRow feedback={feedback} isAdmin={isAdmin} layout={layout} />
      {(isAdmin || feedback.assignee) && (
        <AssigneeRow feedback={feedback} isAdmin={isAdmin} layout={layout} />
      )}
      {isAdmin && <DeadlineRow feedback={feedback} layout={layout} />}
    </div>
  );
}

export function FeedbackMetadataBar({
  feedback,
  isAdmin,
  layout = "bar",
  showActions = true,
}: {
  feedback: FeedbackDetail;
  isAdmin: boolean;
  layout?: FeedbackPropertiesLayout;
  showActions?: boolean;
}) {
  const actions = showActions && (
    <div
      className={
        layout === "panel"
          ? "flex items-center justify-between gap-3 border-t pt-3"
          : "ml-auto flex items-center gap-3"
      }
    >
      <FeedbackDetailActions
        feedback={feedback}
        isAdmin={isAdmin}
        showLabel={layout === "panel"}
      />
    </div>
  );

  return (
    <div
      className={cn(
        layout === "panel"
          ? "space-y-4 p-4"
          : "bg-muted/30 flex flex-wrap items-center gap-3 border-b px-6 py-3"
      )}
    >
      {layout === "panel" && (
        <h2 className="text-body font-medium">Properties</h2>
      )}
      <FeedbackProperties
        feedback={feedback}
        isAdmin={isAdmin}
        layout={layout}
      />

      {layout === "bar" && actions}

      {feedback.isMember && (
        <AiAnalysisDisplay
          {...feedback}
          feedbackId={feedback._id}
          isAdmin={isAdmin}
          layout={layout}
        />
      )}

      {layout === "panel" && actions}
    </div>
  );
}
