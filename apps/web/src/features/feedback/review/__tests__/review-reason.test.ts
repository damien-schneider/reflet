import { describe, expect, it } from "vitest";
import {
  isVague,
  reviewReason,
} from "@/features/feedback/review/review-reason";
import { pending, SPAM } from "@/features/feedback/testing/pending";
import { NOW } from "@/features/feedback/testing/requests";

describe("why a request waits", () => {
  it("is what a person needs to know to decide", () => {
    expect(reviewReason(SPAM, true)).toBe(
      "It reads like spam or a test. Reflet is 97% sure."
    );
    expect(reviewReason(pending("a"), true)).toBe(
      "You approve every request before people see it."
    );
    expect(reviewReason(pending("a"), false)).toBe(
      "It was held back for you to look at."
    );
  });

  it("does not guess while Reflet still reads it", () => {
    const triage = {
      at: NOW,
      reason: null,
      status: "running" as const,
      tags: [],
    };
    expect(reviewReason(pending("a", { triage }), true)).toBe(
      "Reflet is still reading it."
    );
  });
});

describe("a request that is hard to act on", () => {
  it("is marked, unless it is spam anyway", () => {
    expect(isVague(pending("a", { aiUsefulness: 0.1 }))).toBe(true);
    expect(isVague(pending("a", { aiUsefulness: 0.8 }))).toBe(false);
    expect(isVague(pending("a"))).toBe(false);
    expect(isVague({ ...SPAM, aiUsefulness: 0.1 })).toBe(false);
  });
});
