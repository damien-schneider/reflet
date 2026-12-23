import { githubRefusal } from "@reflet/backend/convex/integrations/github/github_failure";
import { describe, expect, it, vi } from "vitest";
import { describeSync } from "@/features/github/lib/github-connection";
import { toWebhookSetupError } from "@/features/github/lib/github-settings-errors";
import {
  describeMapping,
  importStages,
} from "@/features/github/lib/label-mapping";
import { isRepositoryMatch } from "@/features/github/lib/repository-choice";

const NOW = new Date(2026, 2, 12, 15, 0).getTime();

describe("the last sync", () => {
  it("says nothing when there was none", () => {
    expect(describeSync({ isSyncing: false, now: NOW })).toBeNull();
  });

  it("shows work before anything older", () => {
    expect(
      describeSync({
        isSyncing: true,
        lastSyncAt: NOW,
        lastSyncStatus: "error",
        now: NOW,
      })
    ).toEqual({ isFailed: false, text: "Reading from GitHub…" });
  });

  it("gives the reason of a failure and its time", () => {
    expect(
      describeSync({
        isSyncing: false,
        lastSyncAt: NOW - 3_600_000,
        lastSyncError: "access_lost",
        lastSyncStatus: "error",
        now: NOW,
      })
    ).toEqual({
      isFailed: true,
      text: "The last sync failed (Today, 2:00 pm). GitHub no longer lets Reflet into this repository. Connect it again.",
    });
  });
});

describe("a refused connection for new releases", () => {
  const refusal = (status: number, text: string) =>
    githubRefusal(new Response(text, { status }), "testing");

  it("offers to reconnect only when that helps", async () => {
    vi.spyOn(console, "error").mockReturnValue(undefined);

    expect(
      toWebhookSetupError(await refusal(403, "Resource not accessible"))
        .canReconnect
    ).toBe(true);
    const local = toWebhookSetupError(
      await refusal(422, "url is not reachable over the public internet")
    );
    expect(local.canReconnect).toBe(false);
    expect(local.message).toContain("local address");
    expect(toWebhookSetupError("odd").message).toContain("Try again");
  });
});

describe("label rules", () => {
  it("offers one stage per status, the first one", () => {
    const stages = [
      { _id: "a", name: "Later", order: 1, semanticStatus: "open" },
      { _id: "b", name: "Ideas", order: 0, semanticStatus: "open" },
      { _id: "c", name: "Next", order: 2, semanticStatus: "planned" },
    ] as const;
    expect(importStages(stages).map(({ name }) => name)).toEqual([
      "Ideas",
      "Next",
    ]);
  });

  it("puts a rule in one sentence", () => {
    expect(
      describeMapping({
        autoSync: true,
        stageName: "Ideas",
        syncClosedIssues: true,
        tagName: "Bug",
      })
    ).toBe(
      "Lands in Ideas, tagged Bug. New issues come in by themselves, closed issues included."
    );
    expect(describeMapping({ autoSync: false, stageName: undefined })).toBe(
      "Lands in the default stage. Only when you sync."
    );
  });
});

it("finds a repository by any of its words", () => {
  const repository = {
    defaultBranch: "main",
    description: null,
    fullName: "acme/mobile-app",
    id: "1",
    isPrivate: true,
    name: "mobile-app",
  };
  expect(isRepositoryMatch(repository, "")).toBe(true);
  expect(isRepositoryMatch(repository, "Acme app")).toBe(true);
  expect(isRepositoryMatch(repository, "acme web")).toBe(false);
});
