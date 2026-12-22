"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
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

interface SortableItem {
  id: string;
  /** Said when it is picked up, moved and dropped. */
  name: string;
}

/** How far apart the rows are, and where the mark between two of them sits. */
const SPACING = {
  snug: {
    after: "before:-bottom-1",
    before: "before:-top-1",
    list: "gap-1.5",
  },
  tight: { after: "before:-bottom-px", before: "before:-top-px", list: "" },
  wide: {
    after: "before:-bottom-3",
    before: "before:-top-3",
    list: "gap-5.5",
  },
} as const;

type Spacing = keyof typeof SPACING;

type DragId = number | string;

const POINTER_ACTIVATION_DISTANCE_PX = 6;

const announcementsFor = (items: readonly SortableItem[]) => {
  const nameOf = (id: DragId) =>
    items.find((item) => item.id === id)?.name ?? "The row";
  const positionOf = (id: DragId) =>
    items.findIndex((item) => item.id === id) + 1;
  return {
    onDragCancel: ({ active }: { active: { id: DragId } }) =>
      `${nameOf(active.id)} stays at position ${positionOf(active.id)}.`,
    onDragEnd: ({ active, over }: DragEndEvent) =>
      over
        ? `${nameOf(active.id)} moved to position ${positionOf(over.id)}.`
        : `${nameOf(active.id)} dropped.`,
    onDragOver: ({ active, over }: DragEndEvent) =>
      over
        ? `${nameOf(active.id)} is over position ${positionOf(over.id)} of ${items.length}.`
        : `${nameOf(active.id)} is not over a position.`,
    onDragStart: ({ active }: { active: { id: DragId } }) =>
      `Picked up ${nameOf(active.id)}, position ${positionOf(active.id)} of ${items.length}.`,
  };
};

interface SortableListProps<Item extends SortableItem> {
  /** Where the handle sits next to a row, e.g. "-start-6 top-0". */
  handleClassName: string;
  items: readonly Item[];
  /** What one row is, e.g. "monitor". */
  noun: string;
  onReorder: (ids: Item["id"][]) => void;
  renderItem: (item: Item) => React.ReactNode;
  spacing: Spacing;
}

/**
 * Rows that move by their handle, or from the keyboard. They stay in place while
 * one is dragged; the place it would land is marked instead.
 */
export function SortableList<Item extends SortableItem>({
  handleClassName,
  items,
  noun,
  onReorder,
  renderItem,
  spacing,
}: SortableListProps<Item>) {
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: POINTER_ACTIVATION_DISTANCE_PX },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );
  const ids = items.map((item): Item["id"] => item.id);

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) {
      return;
    }
    const positionOf = (target: DragId) =>
      items.findIndex((item) => item.id === target);
    onReorder(arrayMove(ids, positionOf(active.id), positionOf(over.id)));
  };

  return (
    <DndContext
      accessibility={{
        announcements: announcementsFor(items),
        screenReaderInstructions: {
          draggable: `Press Space to pick up the ${noun}, the arrow keys to move it, Space again to drop it, or Escape to cancel.`,
        },
      }}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
      sensors={sensors}
    >
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        <ol className={cn("flex flex-col", SPACING[spacing].list)}>
          {items.map((item) => (
            <SortableRow
              handleClassName={handleClassName}
              item={item}
              key={item.id}
              spacing={spacing}
            >
              {renderItem(item)}
            </SortableRow>
          ))}
        </ol>
      </SortableContext>
    </DndContext>
  );
}

function SortableRow({
  children,
  handleClassName,
  item: { id, name },
  spacing,
}: {
  children: React.ReactNode;
  handleClassName: string;
  item: SortableItem;
  spacing: Spacing;
}) {
  const {
    activeIndex,
    attributes,
    index,
    isDragging,
    isOver,
    listeners,
    setActivatorNodeRef,
    setNodeRef,
  } = useSortable({ id });

  return (
    <li
      className={cn(
        "group/sortable relative",
        isDragging && "opacity-50",
        isOver &&
          !isDragging &&
          cn(
            "before:bg-brand before:absolute before:inset-x-0 before:h-0.5 before:rounded-full",
            activeIndex > index
              ? SPACING[spacing].before
              : SPACING[spacing].after
          )
      )}
      ref={setNodeRef}
    >
      <button
        {...attributes}
        {...listeners}
        aria-label={`Reorder ${name}`}
        className={cn(
          "text-muted-foreground hover:text-foreground focus-visible:outline-ring absolute z-1 flex h-5 w-4 cursor-grab touch-none items-center justify-center rounded-sm opacity-0 transition-opacity duration-150 group-focus-within/sortable:opacity-100 group-hover/sortable:opacity-100 focus-visible:outline-2 active:cursor-grabbing max-md:hidden",
          handleClassName
        )}
        ref={setActivatorNodeRef}
        type="button"
      >
        <DotsSixVertical aria-hidden="true" className="size-4" weight="bold" />
      </button>
      {children}
    </li>
  );
}
