import type { Maintenance } from "@/features/status/lib/health/health-types";
import { dayTimeOf, momentOf } from "@/lib/day-time";
import { changesFrom } from "@/lib/draft-changes";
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

/** What to save, with `null` for a message that was cleared. */
export const maintenanceChanges = (
  opened: MaintenanceDraft,
  draft: MaintenanceDraft
) => {
  const { affected, endsAt, message, startsAt, title } = changesFrom(opened, {
    ...draft,
    message: draft.message.trim(),
    title: draft.title.trim(),
  });
  return {
    affectedMonitorIds: affected,
    endsAt: endsAt && (momentOf(endsAt) ?? undefined),
    message: message === "" ? null : message,
    startsAt: startsAt && (momentOf(startsAt) ?? undefined),
    title,
  };
};
