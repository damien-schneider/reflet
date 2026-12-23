import type { Doc } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import {
  changeFeedbackStatus,
  moveFeedbackQuietly,
} from "../feedback/status_change";
import type { StageTarget } from "./announcements/choice";
import { linkedRequests } from "./announcements/linked_requests";

/**
 * Moves the requests a release was written for. With `quietForMs` nobody is
 * told until then, so taking the publish back in time leaves no trace.
 */
export const moveLinkedRequests = async (
  ctx: MutationCtx,
  release: Doc<"releases">,
  move: { actorId: string; quietForMs?: number; target: StageTarget }
): Promise<void> => {
  const { actorId, quietForMs, target } = move;
  const change = { ...target, actorId, source: "release" as const };
  for (const feedback of await linkedRequests(ctx, release)) {
    if (quietForMs === undefined) {
      await changeFeedbackStatus(ctx, feedback, change);
    } else {
      await moveFeedbackQuietly(ctx, feedback, {
        change,
        delayMs: quietForMs,
        releaseId: release._id,
      });
    }
  }
};
