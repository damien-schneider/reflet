import { describe, expect, it } from "vitest";
import type { BackfillJob } from "@/features/changelog/lib/backfill/backfill-job";
import {
  jobPhase,
  jobProgress,
  jobResult,
} from "@/features/changelog/lib/backfill/backfill-job";

type Group = NonNullable<BackfillJob["groups"]>[number];

const group = (status: Group["status"]): Group => ({
  commitCount: 3,
  dateFrom: 0,
  dateTo: 1,
  id: status,
  status,
  title: "Faster search",
});

const job = {
  fetchedCommits: 40,
  groups: [group("created"), group("created"), group("skipped")],
  skipExistingVersions: true,
  totalGroups: 3,
};

describe("bringing in past releases", () => {
  it("knows whether it still runs", () => {
    expect(jobPhase({ status: "generating" })).toBe("running");
    expect(jobPhase({ status: "completed" })).toBe("done");
    expect(jobPhase({ status: "error" })).toBe("failed");
  });

  it("counts once there is something to count", () => {
    expect(
      jobProgress({ groups: [], status: "fetching_commits", totalGroups: 0 })
    ).toEqual({ percent: null, text: "Reading your commits…" });
    expect(jobProgress({ ...job, status: "generating" })).toEqual({
      percent: 67,
      text: "Writing, 2 of 3 releases",
    });
  });

  it("sums up what came of it", () => {
    expect(jobResult(job)).toBe(
      "Added 2 drafts, skipped 1. Nobody sees them until you publish."
    );
  });

  it("says why there is nothing", () => {
    expect(jobResult({ ...job, fetchedCommits: 0, groups: [] })).toContain(
      "no commits on the branch"
    );
    expect(jobResult({ ...job, groups: [], totalGroups: 0 })).toBe(
      "Every version is on your changelog already."
    );
  });
});
