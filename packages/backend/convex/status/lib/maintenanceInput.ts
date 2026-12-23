import { ConvexError } from "convex/values";
import type { Doc } from "../../_generated/dataModel";
import { MAX_DESCRIPTION_LENGTH } from "../../shared/constants";
import { validateInputLength } from "../../shared/validators";

export const parseMaintenanceMessage = (
  rawMessage: string | null | undefined
): string | undefined => {
  const message = rawMessage?.trim() || undefined;
  validateInputLength(message, MAX_DESCRIPTION_LENGTH, "Message");
  return message;
};

type MaintenanceWindow = Pick<Doc<"statusMaintenances">, "endsAt" | "startsAt">;

const parseChangedStart = (
  current: MaintenanceWindow,
  startsAt: number | undefined,
  now: number
): number => {
  if (startsAt === undefined || startsAt === current.startsAt) {
    return current.startsAt;
  }
  if (current.startsAt <= now) {
    throw new ConvexError(
      "Maintenance has already started, so only its end can change"
    );
  }
  return Math.max(startsAt, now);
};

/** The window after an edit; ending it now is what canceling is for. */
export const parseChangedWindow = (
  current: MaintenanceWindow,
  changes: Partial<MaintenanceWindow>,
  now: number
): MaintenanceWindow => {
  if (current.endsAt <= now) {
    throw new ConvexError("Maintenance has already ended");
  }
  const startsAt = parseChangedStart(current, changes.startsAt, now);
  const endsAt = changes.endsAt ?? current.endsAt;
  if (endsAt <= startsAt) {
    throw new ConvexError("Maintenance must end after it starts");
  }
  if (endsAt <= now) {
    throw new ConvexError("Maintenance must end in the future");
  }
  return { endsAt, startsAt };
};
