import type { Announcements, UniqueIdentifier } from "@dnd-kit/core";
import type { BoardRequest, BoardStage } from "@/features/roadmap/lib/board";
import { stageIdOf } from "@/features/roadmap/lib/drag/drop-zones";

export const DRAG_INSTRUCTIONS =
  "Press M to pick a stage from a list, or a number to send it to that stage. Press Space to pick it up, use the arrow keys to move it, Space to drop it and Escape to cancel.";

export function createAnnouncements(
  requests: readonly BoardRequest[],
  stages: readonly BoardStage[]
): Announcements {
  const titleOf = (id: UniqueIdentifier): string =>
    requests.find(({ _id }) => _id === id)?.title ?? "request";
  const stageOf = (id: UniqueIdentifier | undefined) =>
    stages.find(({ _id }) => _id === stageIdOf(id));

  return {
    onDragCancel: () => "Drag cancelled",
    onDragEnd({ active, over }) {
      const stage = stageOf(over?.id);
      return stage
        ? `Dropped ${titleOf(active.id)} in ${stage.name}`
        : "Drag cancelled";
    },
    onDragOver({ over }) {
      const stage = stageOf(over?.id);
      return stage ? `Over ${stage.name} column` : undefined;
    },
    onDragStart: ({ active }) => `Picked up ${titleOf(active.id)}. Dragging.`,
  };
}
