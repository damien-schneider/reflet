import { describe, expect, it } from "vitest";
import {
  githubStateOf,
  pushProblemText,
} from "@/features/changelog/lib/editor/github-release";
import { previewFrom } from "@/features/changelog/lib/editor/preview-view";
import { commitCountText } from "@/features/changelog/lib/editor/release-notes";
import type { ReleaseReport } from "@/features/changelog/lib/editor/report";
import {
  emptyReport,
  reportLines,
} from "@/features/changelog/lib/editor/report";

const report = (fields: Partial<ReleaseReport> = {}): ReleaseReport => ({
  bounced: 0,
  clicked: 0,
  delivered: 0,
  isPartial: false,
  notifiedAt: 1,
  opened: 0,
  sent: 0,
  ...fields,
});

describe("what became of the emails", () => {
  it("counts in the order it happens", () => {
    expect(
      reportLines(report({ delivered: 198, opened: 100, sent: 200 }))
    ).toEqual([
      { count: 200, label: "Sent" },
      { count: 198, label: "Arrived", share: 99 },
      { count: 100, label: "Opened", share: 50 },
    ]);
  });

  it("leaves openings out while the provider reports none", () => {
    const labels = reportLines(report({ delivered: 2, sent: 2 })).map(
      ({ label }) => label
    );
    expect(labels).toEqual(["Sent", "Arrived"]);
  });

  it("does not say sent before the first email left", () => {
    expect(reportLines(report())).toEqual([]);
    expect(emptyReport({ notifiedAt: 1000 }, 2000)).toBe(
      "The emails are on their way."
    );
    expect(emptyReport({ notifiedAt: null }, 2000)).toBe(
      "It went online without an email."
    );
  });
});

describe("the twin on GitHub", () => {
  const release = { updatedAt: 10 };

  it("is edited where it was written", () => {
    expect(githubStateOf({ ...release, syncedFromGithub: true })).toBe(
      "imported"
    );
  });

  it("tells a missing right from another failure", () => {
    const failed = { ...release, githubPushStatus: "failed" as const };
    expect(githubStateOf(failed)).toBe("failed");
    expect(
      githubStateOf({ ...failed, githubPushErrorType: "permission_denied" })
    ).toBe("no_access");
    expect(
      githubStateOf({ ...failed, githubPushErrorType: "access_lost" })
    ).toBe("no_access");
  });

  it("gives Reflet’s own reason, and never the words of GitHub", () => {
    expect(
      pushProblemText({
        githubPushError: "Set a version first.",
        githubPushErrorType: "missing_version",
      })
    ).toBe("Set a version first.");
    expect(
      pushProblemText({
        githubPushError: "GitHub rejected the release: 422 {json}",
        githubPushErrorType: "unknown",
      })
    ).not.toContain("json");
  });

  it("knows when there is none", () => {
    expect(githubStateOf(release)).toBe("missing");
  });
});

describe("previewFrom", () => {
  it("ignores an address it does not know", () => {
    expect(previewFrom(new URLSearchParams("preview=email"))).toBe("email");
    expect(previewFrom(new URLSearchParams("preview=nope"))).toBeNull();
    expect(previewFrom(new URLSearchParams())).toBeNull();
  });
});

describe("commitCountText", () => {
  it("admits when only the newest commits were read", () => {
    expect(commitCountText(1, 1)).toBe("1 commit");
    expect(commitCountText(24, 24)).toBe("24 commits");
    expect(commitCountText(24, 310)).toBe("24 of 310 commits");
  });
});
