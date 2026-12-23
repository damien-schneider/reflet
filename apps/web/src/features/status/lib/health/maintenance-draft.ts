import type { Maintenance } from "@/features/status/lib/health/health-types";
import type { DayTime } from "@/lib/day-time";
import { dayTimeOf, momentOf } from "@/lib/day-time";
import type { MaintenanceDraft } from "@/store/status-drafts";

const HOUR_MS = 3_600_000;

/** The next full hour, for an hour: nobody plans work for 10:07. */
export const newMaintenanceDraft = (now: number): MaintenanceDraft => {
  const startsAt = Math.ceil((now + 1) / HOUR_MS) * HOUR_MS;
  return {
    affected: [],
    endsAt: dayTimeOf(startsAt + HOUR_MS),
    message: "",
    startsAt: dayTimeOf(startsAt),
    title: "",
  };
};

export const draftFromMaintenance = (
  maintenance: Maintenance
): MaintenanceDraft => ({
  affected: maintenance.affectedMonitorIds,
  endsAt: dayTimeOf(maintenance.endsAt),
  message: maintenance.message ?? "",
  startsAt: dayTimeOf(maintenance.startsAt),
  title: maintenance.title,
});

const endProblem = (start: number | null, end: number | null) => {
  if (end === null) {
    return "Say when it ends.";
  }
  return start !== null && end <= start
    ? "The end must come after the start."
    : null;
};

/** What is missing or wrong, by field. */
export const maintenanceProblems = ({
  endsAt,
  startsAt,
  title,
}: Pick<MaintenanceDraft, "endsAt" | "startsAt" | "title">) => {
  const start = momentOf(startsAt);
  const end = momentOf(endsAt);
  return {
    endsAt: endProblem(start, end),
    startsAt: start === null ? "Say when it starts." : null,
    title: title.trim() ? null : "Say what is planned, in a few words.",
  };
};

/** Undefined while it reads the same. Fields hold no seconds, so those don't count. */
const movedTo = (before: number, value: DayTime): number | undefined => {
  const at = momentOf(value);
  return at === null || at === momentOf(dayTimeOf(before)) ? undefined : at;
};

const sameServices = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && new Set([...a, ...b]).size === a.length;

/** Only what changed; `null` clears the message. */
export const maintenanceChanges = (
  before: Maintenance,
  draft: MaintenanceDraft
) => {
  const title = draft.title.trim();
  const message = draft.message.trim();
  return {
    endsAt: movedTo(before.endsAt, draft.endsAt),
    startsAt: movedTo(before.startsAt, draft.startsAt),
    ...(title !== before.title && { title }),
    ...(message !== (before.message ?? "") && { message: message || null }),
    ...(!sameServices(draft.affected, before.affectedMonitorIds) && {
      affectedMonitorIds: draft.affected,
    }),
  };
};
