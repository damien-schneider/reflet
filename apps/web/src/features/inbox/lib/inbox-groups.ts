import type { InboxLocation } from "@/features/inbox/lib/inbox-location";
import type { ConversationStatus } from "@/features/support/lib/conversation-status";
import { isConversationEditable } from "@/features/support/lib/conversation-status";

export type InboxGroupId = "closed" | "customers" | "waiting";

const GROUP_LABELS: Record<InboxGroupId, string> = {
  closed: "Closed",
  customers: "Waiting on customers",
  waiting: "Waiting for you",
};

const GROUP_ORDER = ["waiting", "customers", "closed"] as const;

interface GroupableRow {
  _id: string;
  closedAt?: number;
  lastMessageAt: number;
  status: ConversationStatus;
}

export interface InboxGroup<Row> {
  id: InboxGroupId;
  label: string;
  rows: Row[];
}

/** Who acts next is the only state the inbox shows. */
const groupOf = (status: ConversationStatus): InboxGroupId => {
  if (!isConversationEditable(status)) {
    return "closed";
  }
  return status === "open" ? "waiting" : "customers";
};

const newestFirst = (id: InboxGroupId) => (a: GroupableRow, b: GroupableRow) =>
  id === "closed"
    ? (b.closedAt ?? b.lastMessageAt) - (a.closedAt ?? a.lastMessageAt)
    : b.lastMessageAt - a.lastMessageAt;

export const groupConversations = <Row extends GroupableRow>(
  rows: readonly Row[]
): InboxGroup<Row>[] =>
  GROUP_ORDER.map((id) => ({
    id,
    label: GROUP_LABELS[id],
    rows: rows
      .filter((row) => groupOf(row.status) === id)
      .toSorted(newestFirst(id)),
  })).filter((group) => group.rows.length > 0);

/** The head of the closed list already says what its only group is. */
export const isNamedByView = (
  groups: readonly Pick<InboxGroup<unknown>, "id">[],
  view: InboxLocation["view"]
): boolean =>
  view === "closed" && groups.length === 1 && groups[0]?.id === "closed";

/** The conversation you are reading never drops out of the list under you. */
export const withOpenConversation = <Row extends GroupableRow>(
  rows: readonly Row[],
  open: Row | null
): Row[] =>
  open === null || rows.some((row) => row._id === open._id)
    ? [...rows]
    : [...rows, open];

/** The row above or below, in the order people see. */
export const neighbourOf = <Row extends GroupableRow>(
  groups: readonly InboxGroup<Row>[],
  currentId: string | null,
  offset: -1 | 1
): Row | undefined => {
  const rows = groups.flatMap((group) => group.rows);
  const current = rows.findIndex((row) => row._id === currentId);
  if (current === -1) {
    return rows[0];
  }
  const next = Math.max(0, Math.min(current + offset, rows.length - 1));
  return rows[next];
};

/** After closing one: the next person waiting, else the one just above. */
export const nextWaiting = <Row extends GroupableRow>(
  groups: readonly InboxGroup<Row>[],
  leavingId: string
): Row | undefined => {
  const waiting = groups.find((group) => group.id === "waiting")?.rows ?? [];
  const position = waiting.findIndex((row) => row._id === leavingId);
  return position === -1
    ? waiting[0]
    : (waiting[position + 1] ?? waiting[position - 1]);
};
