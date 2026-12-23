import type { Doc } from "../../_generated/dataModel";

type JobStatus = Doc<"retroactiveJobs">["status"];

const FINAL_STATUSES: ReadonlySet<JobStatus> = new Set<JobStatus>([
  "completed",
  "error",
  "cancelled",
]);

/** A finished backfill never runs again: a new one is a new job. */
export const isFinalStatus = (status: JobStatus): boolean =>
  FINAL_STATUSES.has(status);
