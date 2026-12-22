import type { api } from "@reflet/backend/convex/_generated/api";
import type { FunctionArgs, FunctionReturnType } from "convex/server";
import { countOf } from "@/lib/count-words";

export type BackfillJob = NonNullable<
  FunctionReturnType<typeof api.changelog.retroactive.getRetroactiveJob>
>;

export type Grouping = FunctionArgs<
  typeof api.changelog.retroactive.startRetroactiveChangelog
>["groupingStrategy"];

export const GROUPINGS: readonly {
  explanation: string;
  label: string;
  value: Grouping;
}[] = [
  {
    explanation: "By version tags when there are any, by topic when not.",
    label: "Let Reflet decide",
    value: "auto",
  },
  {
    explanation: "One release for every version tag.",
    label: "By version tag",
    value: "tags",
  },
  {
    explanation: "One release for every week with commits.",
    label: "By week",
    value: "weekly",
  },
];

type JobPhase = "cancelled" | "done" | "failed" | "running";

export function jobPhase({ status }: Pick<BackfillJob, "status">): JobPhase {
  switch (status) {
    case "cancelled": {
      return "cancelled";
    }
    case "completed": {
      return "done";
    }
    case "error": {
      return "failed";
    }
    default: {
      return "running";
    }
  }
}

type JobGroups = Pick<BackfillJob, "groups">;

const WRITTEN: ReadonlySet<string> = new Set(["created", "generated"]);

const countWritten = ({ groups = [] }: JobGroups): number =>
  groups.filter(({ status }) => WRITTEN.has(status)).length;

const countGroups = (
  { groups = [] }: JobGroups,
  wanted: "error" | "skipped"
): number => groups.filter(({ status }) => status === wanted).length;

export interface JobProgress {
  /** 0 to 100, or null while the number of releases is unknown. */
  percent: number | null;
  text: string;
}

const STEP_TEXT: Partial<Record<BackfillJob["status"], string>> = {
  creating_releases: "Saving the drafts",
  fetching_commits: "Reading your commits",
  fetching_tags: "Reading your version tags",
  generating: "Writing",
};

export function jobProgress(
  job: JobGroups & Pick<BackfillJob, "status" | "totalGroups">
): JobProgress {
  const { status, totalGroups = 0 } = job;
  const step = STEP_TEXT[status] ?? "Getting ready";
  if (totalGroups === 0) {
    return { percent: null, text: `${step}…` };
  }
  const written = countWritten(job);
  return {
    percent: Math.round((written / totalGroups) * 100),
    text: `${step}, ${written} of ${totalGroups} releases`,
  };
}

const NOTHING_FOUND =
  "There were no commits on the branch your releases come from. Check the branch in the settings.";

/** "Added 28 drafts, skipped 2." Or why there is nothing to review. */
export function jobResult(
  job: JobGroups &
    Pick<BackfillJob, "fetchedCommits" | "skipExistingVersions" | "totalGroups">
): string {
  const created = countWritten(job);
  const skipped = countGroups(job, "skipped");
  const failed = countGroups(job, "error");
  if (created > 0) {
    const rest = [
      skipped > 0 ? `skipped ${skipped}` : null,
      failed > 0 ? `couldn’t write ${failed}` : null,
    ].filter((part) => part !== null);
    const drafts = `Added ${countOf(created, "draft")}`;
    return `${[drafts, ...rest].join(", ")}. Nobody sees them until you publish.`;
  }
  if ((job.fetchedCommits ?? 0) === 0) {
    return NOTHING_FOUND;
  }
  if ((job.totalGroups ?? 0) === 0) {
    return job.skipExistingVersions
      ? "Every version is on your changelog already."
      : "Your commits don’t form releases this way. Try another way to group them.";
  }
  return "Your commits were read, but no text could be written. Try again.";
}
