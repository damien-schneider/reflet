"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { Button } from "@ctrl-ui/react/ui/button";
import type { DragEndEvent } from "@dnd-kit/core";
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { DotsSixVertical } from "@phosphor-icons/react";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import type { ReactNode } from "react";

interface SortableMonitor {
  _id: Id<"statusMonitors">;
  name: string;
}

interface SortableMonitorListProps<T extends SortableMonitor> {
  monitors: T[];
  onReorder: (monitorIds: Id<"statusMonitors">[]) => void;
  renderMonitor: (monitor: T) => ReactNode;
}

const POINTER_ACTIVATION_DISTANCE_PX = 6;

/**
 * Monitors reorder by dragging their handle, or with the keyboard: focus the
 * handle, Space to pick up, arrows to move, Space to drop, Escape to cancel.
 * Items stay in place while dragging; the drop target is outlined instead.
 */
export function SortableMonitorList<T extends SortableMonitor>({
  monitors,
  onReorder,
  renderMonitor,
}: SortableMonitorListProps<T>) {
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: POINTER_ACTIVATION_DISTANCE_PX },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );
  const nameOf = (id: string | number) =>
    monitors.find((monitor) => monitor._id === id)?.name ?? "monitor";
  const positionOf = (id: string | number) =>
    monitors.findIndex((monitor) => monitor._id === id) + 1;

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) {
      return;
    }
    const ids = monitors.map((monitor) => monitor._id);
    onReorder(
      arrayMove(ids, positionOf(active.id) - 1, positionOf(over.id) - 1)
    );
  };

  return (
    <DndContext
      accessibility={{
        announcements: {
          onDragCancel: ({ active }) =>
            `${nameOf(active.id)} stays at position ${positionOf(active.id)}.`,
          onDragEnd: ({ active, over }) =>
            over
              ? `${nameOf(active.id)} moved to position ${positionOf(over.id)}.`
              : `${nameOf(active.id)} dropped.`,
          onDragOver: ({ active, over }) =>
            over
              ? `${nameOf(active.id)} is over position ${positionOf(over.id)} of ${monitors.length}.`
              : `${nameOf(active.id)} is not over a position.`,
          onDragStart: ({ active }) =>
            `Picked up ${nameOf(active.id)}, position ${positionOf(active.id)} of ${monitors.length}.`,
        },
        screenReaderInstructions: {
          draggable:
            "Press Space to pick up the monitor, the arrow keys to move it, Space again to drop it, or Escape to cancel.",
        },
      }}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
      sensors={sensors}
    >
      <SortableContext
        items={monitors.map((monitor) => monitor._id)}
        strategy={verticalListSortingStrategy}
      >
        <ol className="space-y-4">
          {monitors.map((monitor) => (
            <SortableMonitorItem
              id={monitor._id}
              key={monitor._id}
              name={monitor.name}
            >
              {renderMonitor(monitor)}
            </SortableMonitorItem>
          ))}
        </ol>
      </SortableContext>
    </DndContext>
  );
}

function SortableMonitorItem({
  children,
  id,
  name,
}: {
  children: ReactNode;
  id: Id<"statusMonitors">;
  name: string;
}) {
  const {
    attributes,
    isDragging,
    isOver,
    listeners,
    setActivatorNodeRef,
    setNodeRef,
  } = useSortable({ id });

  return (
    <li
      className={cn(
        "flex items-start gap-1 rounded-(--radius-panel)",
        isDragging && "opacity-60",
        isOver && !isDragging && "outline-brand outline-2 outline-offset-2"
      )}
      ref={setNodeRef}
    >
      {/* touch-action on the wrapper also covers the handle, so touch drags don't scroll. */}
      <div className="mt-3 shrink-0 touch-none">
        <Button
          {...attributes}
          {...listeners}
          aria-label={`Reorder ${name}`}
          iconOnly
          ref={setActivatorNodeRef}
          size="sm"
          variant="ghost"
        >
          <DotsSixVertical />
        </Button>
      </div>
      <div className="min-w-0 flex-1">{children}</div>
    </li>
  );
}
