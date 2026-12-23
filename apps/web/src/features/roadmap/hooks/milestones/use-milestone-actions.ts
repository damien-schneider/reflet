"use client";

import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useMutation } from "convex/react";
import { showUndoToast } from "@/components/state/undo-toast";
import type { BoardMilestone } from "@/features/roadmap/lib/board";
import type { Horizon } from "@/features/roadmap/lib/milestones/milestone-time";
import {
  horizonOf,
  STORED_HORIZON,
} from "@/features/roadmap/lib/milestones/milestone-time";
import { convexErrorMessage } from "@/lib/convex-error-message";

export interface MilestoneDraft {
  description: string;
  horizon: Horizon;
  isPublic: boolean;
  name: string;
  /** Null for a milestone without a date. */
  targetDate: number | null;
}

const fieldsOf = ({ horizon, targetDate: day, ...draft }: MilestoneDraft) => {
  const targetDate = day ?? undefined;
  return {
    description: draft.description,
    isPublic: draft.isPublic,
    name: draft.name,
    targetDate,
    timeHorizon:
      STORED_HORIZON[
        horizonOf({ targetDate, timeHorizon: STORED_HORIZON[horizon] })
      ],
  };
};

async function attempt(action: () => Promise<unknown>, problem: string) {
  try {
    await action();
  } catch (error) {
    toast.error(convexErrorMessage(error, problem));
  }
}

/** What belongs to a milestone. */
function useMilestoneRequests() {
  const addFeedback = useMutation(
    api.organizations.milestone_actions.addFeedback
  );
  const removeFeedback = useMutation(
    api.organizations.milestone_actions.removeFeedback
  );

  const link = (milestone: BoardMilestone, feedbackId: Id<"feedback">) =>
    attempt(
      () => addFeedback({ feedbackId, milestoneId: milestone._id }),
      "Couldn’t link this request. Try again."
    );

  const unlink = (
    milestone: BoardMilestone,
    request: { _id: Id<"feedback">; title: string }
  ) =>
    attempt(async () => {
      const args = { feedbackId: request._id, milestoneId: milestone._id };
      await removeFeedback(args);
      showUndoToast({
        message: `“${request.title}” is out of ${milestone.name}`,
        onUndo: () => addFeedback(args),
      });
    }, "Couldn’t unlink this request. Try again.");

  return { link, unlink };
}

/** Everything an admin can do to a milestone. */
export function useMilestoneActions(organizationId: Id<"organizations">) {
  const createMilestone = useMutation(api.organizations.milestones.create);
  const update = useMutation(api.organizations.milestones.update);
  const removeMilestone = useMutation(
    api.organizations.milestone_actions.remove
  );
  const requests = useMilestoneRequests();

  const setStatus = (
    { _id, name, status }: BoardMilestone,
    next: BoardMilestone["status"]
  ) =>
    attempt(async () => {
      await update({ id: _id, status: next });
      showUndoToast({
        message:
          next === "completed"
            ? `${name} is marked as shipped`
            : `${name} is open again`,
        onUndo: () => update({ id: _id, status }),
      });
    }, `Couldn’t change ${name}. Try again.`);

  return {
    ...requests,
    /** Throws, so that the form can stay open and say why. */
    create: (draft: MilestoneDraft) =>
      createMilestone({ ...fieldsOf(draft), color: "gray", organizationId }),
    edit: (milestone: BoardMilestone, draft: MilestoneDraft) =>
      update({
        ...fieldsOf(draft),
        clearTargetDate: draft.targetDate === null || undefined,
        id: milestone._id,
      }),
    remove: ({ _id, name }: BoardMilestone) =>
      attempt(
        () => removeMilestone({ id: _id }),
        `Couldn’t delete ${name}. Try again.`
      ),
    reopen: (milestone: BoardMilestone) => setStatus(milestone, "active"),
    ship: (milestone: BoardMilestone) => setStatus(milestone, "completed"),
  };
}

export type MilestoneActions = ReturnType<typeof useMilestoneActions>;
