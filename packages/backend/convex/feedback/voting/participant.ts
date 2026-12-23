import type { Id } from "../../_generated/dataModel";

/** A Reflet account, or a person known through the widget or the API. */
export type Participant =
  { externalUserId: Id<"externalUsers"> } | { userId: string };

/** Tells two votes or two follows of the same person apart from two people. */
export const participantKey = (row: {
  externalUserId?: Id<"externalUsers">;
  userId?: string;
}): string | undefined => {
  if (row.userId) {
    return `user:${row.userId}`;
  }
  return row.externalUserId ? `external:${row.externalUserId}` : undefined;
};
