import { describe, expect, test } from "vitest";
import { shouldPushToGithub } from "../release_sync_state";

const ON = { pushToGithubOnPublish: true };
const PUBLISHED = { isManual: false, isRequested: false };

describe("pushing a release to GitHub", () => {
  test("follows the workspace setting", () => {
    expect(shouldPushToGithub({}, ON, PUBLISHED)).toBe(true);
    expect(shouldPushToGithub({}, undefined, PUBLISHED)).toBe(false);
  });

  test("a release can ask for it when the workspace usually does not", () => {
    const requested = { isManual: false, isRequested: true };
    expect(shouldPushToGithub({}, undefined, requested)).toBe(true);
  });

  test("notes somebody wrote on GitHub are only replaced by hand", () => {
    const writtenOnGithub = { githubReleaseId: "1" };
    expect(shouldPushToGithub(writtenOnGithub, ON, PUBLISHED)).toBe(false);
    expect(
      shouldPushToGithub(writtenOnGithub, ON, {
        isManual: true,
        isRequested: false,
      })
    ).toBe(true);
  });

  test("a release that comes from GitHub is never sent back", () => {
    const imported = { githubReleaseId: "1", syncedFromGithub: true };
    expect(
      shouldPushToGithub(imported, ON, { isManual: true, isRequested: true })
    ).toBe(false);
  });
});
