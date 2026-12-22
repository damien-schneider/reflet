import type { Doc } from "../../../_generated/dataModel";

/** Also fits a monitor that is shown as under maintenance: neither rule holds. */
interface MonitorState {
  consecutiveFailures: number;
  status: Doc<"statusMonitors">["status"] | "maintenance";
}

export type MonitorTrouble = "down" | "failing" | "slow";

export const TROUBLES_WORST_FIRST: readonly MonitorTrouble[] = [
  "down",
  "failing",
  "slow",
];

/** "degraded" covers two things: a slow answer, or a failure not yet confirmed. */
export const isSlowNow = ({
  consecutiveFailures,
  status,
}: MonitorState): boolean => status === "degraded" && consecutiveFailures === 0;

export const isFailingNow = ({
  consecutiveFailures,
  status,
}: MonitorState): boolean =>
  status === "major_outage" ||
  (status === "degraded" && consecutiveFailures > 0);

/** The one word a monitor in trouble gets, null when there is none. */
export const troubleOf = (monitor: MonitorState): MonitorTrouble | null => {
  if (monitor.status === "major_outage") {
    return "down";
  }
  if (isFailingNow(monitor)) {
    return "failing";
  }
  return isSlowNow(monitor) ? "slow" : null;
};
