"use client";

import type {
  DragEndEvent,
  DragMoveEvent,
  DragStartEvent,
} from "@dnd-kit/core";
import {
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { useAtom, useSetAtom } from "jotai";
import type { MoveRequest } from "@/features/roadmap/hooks/use-move-request";
import type { Lane } from "@/features/roadmap/lib/board";
import {
  isMapZone,
  laneCoordinates,
  stageIdOf,
} from "@/features/roadmap/lib/drag/drop-zones";
import {
  dropIndexAt,
  isSamePlace,
  neighboursAt,
} from "@/features/roadmap/lib/drag/move";
import type { DropTarget } from "@/store/roadmap";
import { dropTargetAtom, liftedRequestIdAtom } from "@/store/roadmap";

const MOUSE_DISTANCE_PX = 8;
const TOUCH_DELAY_MS = 300;
const TOUCH_TOLERANCE_PX = 5;

export const laneListId = (stageId: string): string => `lane-${stageId}`;

/** Layout positions, so a card that is still sliding does not count twice. */
function dropIndexIn(stageId: string, draggedId: string, y: number): number {
  const list = document.getElementById(laneListId(stageId));
  if (!list) {
    return 0;
  }
  const { top } = list.getBoundingClientRect();
  const middles = [...list.querySelectorAll<HTMLElement>("[data-card]")]
    .filter((card) => card.dataset.card !== draggedId)
    .map((card) => card.offsetTop + card.offsetHeight / 2);
  return dropIndexAt(middles, y - top);
}

function useBoardSensors() {
  return useSensors(
    useSensor(MouseSensor, {
      activationConstraint: { distance: MOUSE_DISTANCE_PX },
    }),
    useSensor(TouchSensor, {
      activationConstraint: {
        delay: TOUCH_DELAY_MS,
        tolerance: TOUCH_TOLERANCE_PX,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: laneCoordinates,
      keyboardCodes: {
        cancel: ["Escape"],
        end: ["Space", "Enter"],
        start: ["Space"],
      },
    })
  );
}

function targetOf(
  { active, over }: DragMoveEvent,
  lanes: readonly Lane[]
): DropTarget | null {
  const lane = lanes.find(({ stage }) => stage._id === stageIdOf(over?.id));
  const rect = active.rect.current.translated;
  if (!(lane && rect)) {
    return null;
  }
  const draggedId = String(active.id);
  const isHome = lane.requests.some(({ _id }) => _id === draggedId);
  if (isMapZone(over?.id)) {
    return isHome ? null : { index: null, stageId: lane.stage._id };
  }
  const middle = rect.top + rect.height / 2;
  const index = dropIndexIn(lane.stage._id, draggedId, middle);
  return isSamePlace(lane, draggedId, index)
    ? null
    : { index, stageId: lane.stage._id };
}

const isSameTarget = (a: DropTarget | null, b: DropTarget | null): boolean =>
  a?.stageId === b?.stageId && a?.index === b?.index;

export function useRoadmapDrag(lanes: readonly Lane[], move: MoveRequest) {
  const sensors = useBoardSensors();
  const setLiftedId = useSetAtom(liftedRequestIdAtom);
  const [target, setTarget] = useAtom(dropTargetAtom);

  const findRequest = (id: string) =>
    lanes
      .flatMap(({ requests }) => requests)
      .find((request) => request._id === id);

  const drop = () => {
    setLiftedId(null);
    setTarget(null);
  };

  const onDragStart = ({ active }: DragStartEvent) => {
    setLiftedId(findRequest(String(active.id))?._id ?? null);
  };

  const onDragMove = (event: DragMoveEvent) => {
    const next = targetOf(event, lanes);
    if (!isSameTarget(next, target)) {
      setTarget(next);
    }
  };

  const onDragEnd = ({ active }: DragEndEvent) => {
    drop();
    const request = findRequest(String(active.id));
    const lane = lanes.find(({ stage }) => stage._id === target?.stageId);
    if (!(request && lane && target)) {
      return;
    }
    const neighbours =
      target.index === null
        ? {}
        : neighboursAt(lane, request._id, target.index);
    move(request, { ...neighbours, stage: lane.stage });
  };

  return {
    onDragCancel: drop,
    onDragEnd,
    onDragMove,
    onDragOver: onDragMove,
    onDragStart,
    sensors,
  };
}
