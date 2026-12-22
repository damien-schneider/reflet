"use client";

import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { STATUS_DEFINITIONS } from "@reflet/backend/convex/organizations/status_definitions";
import { useMutation } from "convex/react";
import type { BoardStage } from "@/features/roadmap/lib/board";
import type { Shift } from "@/features/roadmap/lib/stage-order";
import { orderAfter, shiftStage } from "@/features/roadmap/lib/stage-order";
import { convexErrorMessage } from "@/lib/convex-error-message";
import type { StageStatus } from "@/lib/stage";

export interface StageDraft {
  name: string;
  semanticStatus: StageStatus;
}

const lookOf = ({ semanticStatus }: Pick<StageDraft, "semanticStatus">) => {
  const { color, icon } = STATUS_DEFINITIONS[semanticStatus];
  return { color, icon };
};

/** Every change an admin can make to the stages. All of them throw on failure. */
export function useStageActions(
  organizationId: Id<"organizations">,
  stages: readonly BoardStage[]
) {
  const create = useMutation(api.organizations.status_mutations.create);
  const update = useMutation(api.organizations.status_mutations.update);
  const reorder = useMutation(api.organizations.status_mutations.reorder);
  const remove = useMutation(api.organizations.status_mutations.remove);

  const add = async (draft: StageDraft, after?: BoardStage) => {
    const id = await create({ ...draft, ...lookOf(draft), organizationId });
    if (after?.semanticStatus === draft.semanticStatus) {
      await reorder({
        orderedIds: orderAfter(stages, id, after._id),
        organizationId,
      });
    }
  };

  const edit = async (stage: BoardStage, draft: StageDraft) => {
    const hasNewPhase = draft.semanticStatus !== stage.semanticStatus;
    await update({
      id: stage._id,
      name: draft.name,
      ...(hasNewPhase
        ? { ...lookOf(draft), semanticStatus: draft.semanticStatus }
        : {}),
    });
  };

  const shift = async (stage: BoardStage, direction: Shift) => {
    const orderedIds = shiftStage(stages, stage._id, direction);
    if (!orderedIds) {
      return;
    }
    try {
      await reorder({ orderedIds, organizationId });
    } catch (error) {
      toast.error(
        convexErrorMessage(error, `Couldn’t move “${stage.name}”. Try again.`)
      );
    }
  };

  return { add, edit, remove, shift };
}
