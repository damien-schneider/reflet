import { MAX_TITLE_LENGTH } from "@reflet/backend/convex/shared/constants";
import { publicNameProblem } from "@reflet/backend/convex/status/lib/monitors/monitor_name";
import type { Monitor } from "@/features/status/lib/health/health-types";
import { responseChecksFromDraft } from "@/features/status/lib/response-checks";

// Match the server's limits.
const SLOW_OFF = 0;

export const CHECK_INTERVALS = [
  { label: "Every minute", value: 1 },
  { label: "Every 5 minutes", value: 5 },
  { label: "Every 10 minutes", value: 10 },
  { label: "Every 30 minutes", value: 30 },
  { label: "Every hour", value: 60 },
] as const;

export const SLOW_THRESHOLDS = [
  { label: "Never", value: SLOW_OFF },
  { label: "Over 500 ms", value: 500 },
  { label: "Over 1 second", value: 1000 },
  { label: "Over 2 seconds", value: 2000 },
  { label: "Over 5 seconds", value: 5000 },
] as const;

export const ALERT_THRESHOLDS = [
  { label: "1 failed check", value: 1 },
  { label: "2 failed checks in a row", value: 2 },
  { label: "3 failed checks in a row", value: 3 },
  { label: "5 failed checks in a row", value: 5 },
] as const;

const HAS_HTTP_SCHEME = /^https?:\/\//i;
const LEADING_WWW = /^www\./;
const TRAILING_SLASH = /\/$/;

/** People paste "acme.com"; checks need the whole address. */
export const toFullUrl = (input: string): string => {
  const trimmed = input.trim();
  return trimmed === "" || HAS_HTTP_SCHEME.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
};

/** "api.acme.com/health": the part of an address people read. */
export const shortAddress = (url: string): string =>
  url.replace(HAS_HTTP_SCHEME, "").replace(TRAILING_SLASH, "");

export const nameFromUrl = (url: string): string => {
  if (!URL.canParse(url)) {
    return shortAddress(url).slice(0, MAX_TITLE_LENGTH);
  }
  const { hostname, pathname } = new URL(url);
  const host = hostname.replace(LEADING_WWW, "");
  const [firstPathPart] = pathname.split("/").filter(Boolean);
  const name = firstPathPart ? `${host}/${firstPathPart}` : host;
  return name.slice(0, MAX_TITLE_LENGTH);
};

const ROOM_FOR_A_BUSY_HOUR = 3;

/** Three times what the first answer took, so an ordinary busy hour stays quiet. */
export const suggestSlowThreshold = (responseTimeMs: number): number =>
  SLOW_THRESHOLDS.find(
    ({ value }) =>
      value !== SLOW_OFF && value >= responseTimeMs * ROOM_FOR_A_BUSY_HOUR
  )?.value ?? SLOW_OFF;

export interface MonitorDraft {
  alertThreshold: number;
  checkIntervalMinutes: number;
  groupName: string;
  isPublic: boolean;
  keyword: string;
  method: "GET" | "HEAD";
  name: string;
  slowAboveMs: number;
  statusCodes: string;
  url: string;
}

const DEFAULT_INTERVAL_MINUTES = 5;
const DEFAULT_ALERT_THRESHOLD = 3;

export const NEW_MONITOR_DRAFT: MonitorDraft = {
  alertThreshold: DEFAULT_ALERT_THRESHOLD,
  checkIntervalMinutes: DEFAULT_INTERVAL_MINUTES,
  groupName: "",
  isPublic: false,
  keyword: "",
  method: "GET",
  name: "",
  slowAboveMs: SLOW_OFF,
  statusCodes: "",
  url: "",
};

export const draftFromMonitor = (monitor: Monitor): MonitorDraft => ({
  alertThreshold: monitor.alertThreshold,
  checkIntervalMinutes: monitor.checkIntervalMinutes,
  groupName: monitor.groupName ?? "",
  isPublic: monitor.isPublic,
  keyword: monitor.bodyKeyword ?? "",
  method: monitor.method ?? "GET",
  name: monitor.name,
  slowAboveMs: monitor.degradedResponseTimeMs ?? SLOW_OFF,
  statusCodes: monitor.expectedStatusCodes?.join(", ") ?? "",
  url: monitor.url,
});

/** What the check asks for, shared by the test and the saved monitor. */
export const probeFromDraft = (draft: MonitorDraft) => ({
  ...responseChecksFromDraft(draft),
  // A keyword lives in the body, which only GET returns.
  method: draft.keyword.trim() ? ("GET" as const) : draft.method,
  url: toFullUrl(draft.url),
});

/** Visitors read the name of a public monitor, so it can't be taken from the address. */
export const nameProblemOf = ({
  isPublic,
  name,
}: Pick<MonitorDraft, "isPublic" | "name">): string | null => {
  const written = name.trim();
  if (!isPublic) {
    return null;
  }
  return written === ""
    ? "Visitors read this name. Write one they know, such as Website."
    : publicNameProblem(written);
};

export const newMonitorFromDraft = (draft: MonitorDraft) => {
  const probe = probeFromDraft(draft);
  return {
    ...probe,
    alertThreshold: draft.alertThreshold,
    checkIntervalMinutes: draft.checkIntervalMinutes,
    degradedResponseTimeMs: draft.slowAboveMs || undefined,
    groupName: draft.groupName.trim() || undefined,
    isPublic: draft.isPublic,
    name: draft.name.trim() || nameFromUrl(probe.url),
  };
};

const isSame = (a: unknown, b: unknown): boolean =>
  JSON.stringify(a) === JSON.stringify(b);

/** Only what changed, with `null` for what was cleared. */
export const monitorChanges = (monitor: Monitor, draft: MonitorDraft) => {
  const before = newMonitorFromDraft(draftFromMonitor(monitor));
  const after = newMonitorFromDraft(draft);
  const changed = <Value>(from: Value, to: Value) => !isSame(from, to);
  return {
    ...(changed(before.alertThreshold, after.alertThreshold) && {
      alertThreshold: after.alertThreshold,
    }),
    ...(changed(before.bodyKeyword, after.bodyKeyword) && {
      bodyKeyword: after.bodyKeyword ?? null,
    }),
    ...(changed(before.checkIntervalMinutes, after.checkIntervalMinutes) && {
      checkIntervalMinutes: after.checkIntervalMinutes,
    }),
    ...(changed(
      before.degradedResponseTimeMs,
      after.degradedResponseTimeMs
    ) && { degradedResponseTimeMs: after.degradedResponseTimeMs ?? null }),
    ...(changed(before.expectedStatusCodes, after.expectedStatusCodes) && {
      expectedStatusCodes: after.expectedStatusCodes ?? null,
    }),
    ...(changed(before.groupName, after.groupName) && {
      groupName: after.groupName ?? null,
    }),
    ...(changed(before.isPublic, after.isPublic) && {
      isPublic: after.isPublic,
    }),
    ...(changed(before.method, after.method) && { method: after.method }),
    ...(changed(before.name, after.name) && { name: after.name }),
    ...(changed(before.url, after.url) && { url: after.url }),
  };
};
