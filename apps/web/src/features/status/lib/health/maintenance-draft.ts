import type {
  Maintenance,
  MonitorId,
} from "@/features/status/lib/health/health-types";

export interface MaintenanceDraft {
  affected: Set<MonitorId>;
  endsAt: string;
  message: string;
  startsAt: string;
  title: string;
}

const HOUR_MS = 3_600_000;
const MINUTE_MS = 60_000;

/** The value a `datetime-local` input takes, on the reader's own clock. */
export const toLocalInput = (at: number): string => {
  const offsetMs = new Date(at).getTimezoneOffset() * MINUTE_MS;
  return new Date(at - offsetMs).toISOString().slice(0, 16);
};

/** `null` while the field is empty or half typed. */
export const fromLocalInput = (value: string): number | null => {
  const at = new Date(value).getTime();
  return Number.isNaN(at) ? null : at;
};

/** The next full hour, for an hour: nobody plans work for 10:07. */
export const newMaintenanceDraft = (now: number): MaintenanceDraft => {
  const startsAt = Math.ceil((now + 1) / HOUR_MS) * HOUR_MS;
  return {
    affected: new Set(),
    endsAt: toLocalInput(startsAt + HOUR_MS),
    message: "",
    startsAt: toLocalInput(startsAt),
    title: "",
  };
};

export const draftFromMaintenance = (
  maintenance: Maintenance
): MaintenanceDraft => ({
  affected: new Set(maintenance.affectedMonitorIds),
  endsAt: toLocalInput(maintenance.endsAt),
  message: maintenance.message ?? "",
  startsAt: toLocalInput(maintenance.startsAt),
  title: maintenance.title,
});

export type WindowProblem = "ends-before-start" | "missing" | null;

export const windowProblem = ({
  endsAt,
  startsAt,
}: Pick<MaintenanceDraft, "endsAt" | "startsAt">): WindowProblem => {
  const start = fromLocalInput(startsAt);
  const end = fromLocalInput(endsAt);
  if (start === null || end === null) {
    return "missing";
  }
  return end > start ? null : "ends-before-start";
};

const sameServices = (a: ReadonlySet<string>, b: readonly string[]) =>
  a.size === b.length && b.every((id) => a.has(id));

/** Only what changed; `null` clears the message. */
export const maintenanceChanges = (
  before: Maintenance,
  draft: MaintenanceDraft
) => {
  const startsAt = fromLocalInput(draft.startsAt) ?? before.startsAt;
  const endsAt = fromLocalInput(draft.endsAt) ?? before.endsAt;
  const original = draftFromMaintenance(before);
  const title = draft.title.trim();
  const message = draft.message.trim();
  return {
    ...(title !== before.title && { title }),
    ...(message !== (before.message ?? "") && { message: message || null }),
    ...(draft.startsAt !== original.startsAt && { startsAt }),
    ...(draft.endsAt !== original.endsAt && { endsAt }),
    ...(!sameServices(draft.affected, before.affectedMonitorIds) && {
      affectedMonitorIds: [...draft.affected],
    }),
  };
};
