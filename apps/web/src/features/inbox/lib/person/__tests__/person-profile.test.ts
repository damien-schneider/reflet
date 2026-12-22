import { describe, expect, it } from "vitest";
import {
  countLabel,
  profileContact,
  profileFacts,
  profileTrust,
  repliesReach,
  seenFacts,
} from "@/features/inbox/lib/person/person-profile";

const SEEN = {
  browser: "Safari 18.1",
  language: "fr-FR",
  lastSeenAt: 1,
  os: "macOS",
  pageUrl: "https://app.acme.com/billing/invoices?id=1",
  timeZone: "America/New_York",
};

describe("a person profile", () => {
  it("never calls an unsigned name verified", () => {
    expect(profileTrust({ kind: "named" })).toBe("unverified");
    expect(profileTrust({ kind: "visitor" })).toBe("visitor");
    expect(profileTrust({ kind: "verified" })).toBe("verified");
  });

  it("prints the fields of the app as the app wrote them", () => {
    expect(
      profileFacts({
        appFields: [
          { key: "plan", value: "Pro, yearly" },
          { key: "seats", value: 24 },
          { key: "trial", value: false },
        ],
        kind: "verified",
        seen: SEEN,
      })
    ).toEqual([
      { label: "plan", value: "Pro, yearly" },
      { label: "seats", value: "24" },
      { label: "trial", value: "no" },
    ]);
  });

  it("shows what the browser said for a visitor", () => {
    expect(
      profileFacts({ appFields: [], kind: "visitor", seen: SEEN })
    ).toEqual([
      { label: "Page", value: "app.acme.com/billing/invoices" },
      { label: "Browser", value: "Safari on macOS" },
      { label: "Language", value: "French" },
      { label: "Time zone", value: "America/New York" },
    ]);
    expect(seenFacts(null)).toEqual([]);
  });

  it("says when an address is only what they typed", () => {
    expect(profileContact({ email: "a@b.co", isEmailConfirmed: false })).toBe(
      "a@b.co, not confirmed"
    );
    expect(profileContact({ isEmailConfirmed: false })).toBe("No email yet");
  });

  it("counts without pretending to know what comes after a hundred", () => {
    expect(countLabel({ count: 1, hasMore: false }, "vote")).toBe("1 vote");
    expect(countLabel({ count: 100, hasMore: true }, "vote")).toBe(
      "100+ votes"
    );
  });

  it("leaves the reach out for people who may not see it", () => {
    expect(
      repliesReach({
        releases: { byEmail: true, reason: "emailed" },
        replies: null,
      })
    ).toBeUndefined();
  });
});
