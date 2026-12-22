import { describe, expect, it } from "vitest";
import { claimText } from "@/features/feedback/request/agent/claim-text";
import { effortText } from "@/features/feedback/request/details/rows/effort-text";
import { sortedText } from "@/features/feedback/request/details/use-sort-again";
import { NOW } from "@/features/feedback/testing/requests";

const HOUR = 3_600_000;

describe("the effort of a request", () => {
  it("joins what is known", () => {
    expect(effortText({ complexity: "simple", timeEstimate: "1 hour" })).toBe(
      "Simple, 1 hour"
    );
    expect(effortText({ timeEstimate: "1 hour" })).toBe("1 hour");
    expect(effortText({})).toBe("Not estimated");
  });
});

describe("the last time Reflet read it", () => {
  const run = { at: NOW, reason: null, tags: [] };

  it("says how it went", () => {
    expect(sortedText(null, NOW)).toBeNull();
    expect(sortedText({ ...run, status: "completed" }, NOW)).toMatch(
      /^Sorted by Reflet today/
    );
    expect(sortedText({ ...run, status: "failed" }, NOW)).toBe(
      "Reflet couldn’t sort this one"
    );
    expect(sortedText({ ...run, status: "stale" }, NOW)).toBe(
      "Edited since Reflet sorted it"
    );
  });
});

describe("the claim of an agent", () => {
  const claim = { claimedAt: NOW, claimedBy: "claude", pullRequest: null };

  it("says when it is free again", () => {
    expect(claimText({ ...claim, expiresAt: NOW + 2 * HOUR }, NOW)).toMatch(
      /^Claimed today, \d+:\d\d [ap]m\. Free again at \d+:\d\d [ap]m\.$/
    );
  });

  it("does not run out while a pull request is open", () => {
    expect(
      claimText(
        {
          ...claim,
          expiresAt: null,
          pullRequest: {
            number: 12,
            url: "https://github.com/acme/app/pull/12",
          },
        },
        NOW
      )
    ).toMatch(/It opened a pull request\.$/);
  });
});
