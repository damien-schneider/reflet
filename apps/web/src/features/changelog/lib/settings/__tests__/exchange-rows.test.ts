import { describe, expect, it } from "vitest";
import type { ReleaseExchange } from "@/features/changelog/lib/settings/exchange-rows";
import {
  exchangeRows,
  sameOnBothSides,
} from "@/features/changelog/lib/settings/exchange-rows";
import { usualSteps } from "@/features/changelog/lib/settings/usual-step";
import { toId } from "@/lib/convex-helpers";

const onGithub = {
  _id: toId("githubReleases", "gh_1"),
  createdAt: 1,
  githubReleaseId: "1",
  htmlUrl: "https://github.com/a/b/releases/v1",
  name: "Faster search",
  publishedAt: 10,
  tagName: "v1.0.0",
};

const inReflet: ReleaseExchange["refletOnly"][number] = {
  _id: toId("releases", "rel_1"),
  githubPushError: undefined,
  githubPushErrorType: undefined,
  githubPushStatus: undefined,
  publishedAt: 20,
  title: "Dark mode",
  version: "4.1",
};

describe("exchangeRows", () => {
  it("puts the newest first, whatever side it is on", () => {
    const rows = exchangeRows({
      githubOnly: [onGithub],
      refletOnly: [inReflet],
      synced: [],
    });
    expect(
      rows.map(({ action, title, where }) => [title, where, action])
    ).toEqual([
      ["Dark mode", "4.1 · Only here", "Create on GitHub"],
      ["Faster search", "v1.0.0 · Only on GitHub", "Bring in"],
    ]);
  });

  it("shows the tag once when a release has no name", () => {
    const [row] = exchangeRows({
      githubOnly: [{ ...onGithub, name: "" }],
      refletOnly: [],
      synced: [],
    });
    expect(row).toMatchObject({ title: "v1.0.0", where: "Only on GitHub" });
  });

  it("says why GitHub did not take a release", () => {
    const [row] = exchangeRows({
      githubOnly: [],
      refletOnly: [
        {
          ...inReflet,
          githubPushErrorType: "permission_denied",
          githubPushStatus: "failed",
        },
      ],
      synced: [],
    });
    expect(row?.action).toBe("Try again");
    expect(row?.where).toContain("may not write releases");
  });
});

describe("sameOnBothSides", () => {
  it("counts like a person", () => {
    expect(sameOnBothSides(0)).toBe("No release is on both sides yet.");
    expect(sameOnBothSides(1)).toBe("1 release is on both sides.");
    expect(sameOnBothSides(4)).toBe("4 releases are on both sides.");
  });
});

describe("usualSteps", () => {
  it("shows the number each answer leads to, once it is known", () => {
    expect(
      usualSteps([{ increment: "minor", label: "Minor", version: "4.2" }])
    ).toEqual([
      { label: "Fixes", value: "patch" },
      { label: "New features, 4.2", value: "minor" },
      { label: "Big changes", value: "major" },
    ]);
  });
});
