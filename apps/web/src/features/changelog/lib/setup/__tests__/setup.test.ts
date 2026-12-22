import { describe, expect, it } from "vitest";
import {
  releaseWorkflow,
  releaseWorkflowPrompt,
  WORKFLOW_PATH,
} from "@/features/changelog/lib/setup/release-workflow";
import { planFor, setupSteps } from "@/features/changelog/lib/setup/setup-plan";

/** https://github.com/googleapis/release-please-action, version 4. */
const ACTION_INPUTS = new Set([
  "changelog-host",
  "config-file",
  "fork",
  "github-api-url",
  "github-graphql-url",
  "include-component-in-tag",
  "manifest-file",
  "path",
  "proxy-server",
  "release-as",
  "release-type",
  "repo-url",
  "skip-github-pull-request",
  "skip-github-release",
  "skip-labeling",
  "target-branch",
  "token",
  "versioning-strategy",
]);

describe("planFor", () => {
  it("sends releases to GitHub when they start here", () => {
    expect(planFor("commits", undefined)).toMatchObject({
      bringsIn: false,
      settings: { pushToGithubOnPublish: true },
    });
  });

  it("brings releases in, as drafts, when a tool publishes them", () => {
    expect(planFor("github", undefined)).toMatchObject({
      bringsIn: true,
      settings: {
        autoPublishImported: false,
        pushToGithubOnPublish: false,
        // release-please tags "v1.2.3".
        versionPrefix: "v",
      },
    });
  });

  it("leaves GitHub alone for releases written by hand", () => {
    expect(planFor("by_hand", undefined)).toMatchObject({
      bringsIn: false,
      settings: { pushToGithubOnPublish: false },
    });
  });

  it("keeps the branch and the way of counting that were set before", () => {
    const { settings } = planFor("commits", {
      targetBranch: "release",
      versionIncrement: "minor",
    });
    expect(settings).toMatchObject({
      targetBranch: "release",
      versionIncrement: "minor",
    });
  });
});

describe("setupSteps", () => {
  it("only asks for a file in the repository when a tool needs one", () => {
    const idsFor = (start: "by_hand" | "commits" | "github") =>
      setupSteps({ start }).map(({ id }) => id);
    expect(idsFor("commits")).toEqual(["start", "details"]);
    expect(idsFor("by_hand")).toEqual(["start", "details"]);
    expect(idsFor("github")).toEqual(["start", "details", "repository"]);
  });
});

describe("releaseWorkflow", () => {
  it("runs on the branch the releases come from", () => {
    const file = releaseWorkflow("develop");
    expect(file).toContain("- develop");
    expect(file).toContain("target-branch: develop");
  });

  it("only passes what the action accepts", () => {
    const [, inputs = ""] = releaseWorkflow("main").split("with:\n");
    const names = inputs
      .split("\n")
      .filter((line) => line.trim() !== "")
      .map((line) => line.trim().split(":")[0] ?? "");
    expect(names.length).toBeGreaterThan(0);
    for (const name of names) {
      expect(ACTION_INPUTS).toContain(name);
    }
  });
});

describe("releaseWorkflowPrompt", () => {
  const prompt = releaseWorkflowPrompt({
    branch: "main",
    repository: "acme/web",
  });

  it("carries the file, where it goes and how commits count", () => {
    expect(prompt).toContain("acme/web");
    expect(prompt).toContain(WORKFLOW_PATH);
    expect(prompt).toContain(releaseWorkflow("main"));
    expect(prompt).toContain("`feat!:`");
  });

  it("stops where another tool already publishes", () => {
    expect(prompt).toContain("Changesets or semantic-release, change nothing");
  });
});
