import type { FeedbackStatusValue } from "../shared/validators";

/** Far above any real board; keeps every read of the stages bounded. */
export const MAX_STAGES = 100;

export const STATUS_DEFINITIONS = {
  closed: { color: "gray", group: "closed", icon: "x-circle", name: "Closed" },
  completed: {
    color: "green",
    group: "completed",
    icon: "check-circle",
    name: "Shipped",
  },
  in_progress: {
    color: "purple",
    group: "in_progress",
    icon: "spinner",
    name: "In progress",
  },
  open: { color: "gray", group: "not_started", icon: "clock", name: "Backlog" },
  planned: {
    color: "blue",
    group: "not_started",
    icon: "calendar",
    name: "Planned",
  },
  under_review: {
    color: "yellow",
    group: "not_started",
    icon: "magnifying-glass",
    name: "In review",
  },
} as const;

export const DEFAULT_STATUSES = (
  ["open", "planned", "in_progress", "completed"] as const
).map((semanticStatus, order) => ({
  color: STATUS_DEFINITIONS[semanticStatus].color,
  icon: STATUS_DEFINITIONS[semanticStatus].icon,
  name: STATUS_DEFINITIONS[semanticStatus].name,
  order,
  semanticStatus,
}));

export const LIFECYCLE_RANK: Record<FeedbackStatusValue, number> = {
  closed: 5,
  completed: 4,
  in_progress: 3,
  open: 0,
  planned: 2,
  under_review: 1,
};

export const sortColumnsByLifecycle = <
  Column extends { order: number; semanticStatus: FeedbackStatusValue },
>(
  columns: Column[]
) =>
  columns.sort(
    (a, b) =>
      LIFECYCLE_RANK[a.semanticStatus] - LIFECYCLE_RANK[b.semanticStatus] ||
      a.order - b.order
  );

export const statusGroup = (status: FeedbackStatusValue) =>
  STATUS_DEFINITIONS[status].group;
