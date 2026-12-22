import { describe, expect, it } from "vitest";
import {
  factsHeading,
  personFirstName,
  personInitials,
  personName,
  resolveTrust,
  trustExplanation,
  trustLabel,
} from "@/lib/person";

describe("personName", () => {
  it("prefers the name, then the email", () => {
    expect(personName({ email: "sofia@acme.com", name: "Sofia Klein" })).toBe(
      "Sofia Klein"
    );
    expect(personName({ email: "sofia@acme.com", name: "  " })).toBe(
      "sofia@acme.com"
    );
  });

  it("says Visitor instead of guessing", () => {
    expect(personName({})).toBe("Visitor");
    expect(personFirstName({ email: "sofia.klein@acme.com" })).toBeNull();
  });
});

describe("personFirstName", () => {
  it("takes the first word", () => {
    expect(personFirstName({ name: " Sofia  Klein " })).toBe("Sofia");
    expect(personFirstName({ name: "陈美玲" })).toBe("陈美玲");
  });
});

describe("personInitials", () => {
  it("uses two letters of a name and one of an email", () => {
    expect(personInitials({ name: "Sofia Klein" })).toBe("SK");
    expect(personInitials({ email: "sofia@acme.com" })).toBe("S");
    expect(personInitials({ name: null })).toBeNull();
  });
});

describe("factsHeading", () => {
  it("does not call an unsigned claim a fact", () => {
    expect(factsHeading("verified")).toBe("From your app");
    expect(factsHeading("unverified")).toBe("What your app said");
  });
});

describe("resolveTrust", () => {
  it("only calls a signed app identity verified", () => {
    expect(resolveTrust({ appUser: { verified: true } })).toBe("verified");
    expect(resolveTrust({ appUser: {} })).toBe("unverified");
    expect(
      resolveTrust({ accountId: "user_1", appUser: { verified: false } })
    ).toBe("unverified");
    expect(resolveTrust({ accountId: "user_1" })).toBe("portal");
    expect(resolveTrust({})).toBe("visitor");
  });

  it("explains every level", () => {
    for (const trust of [
      "verified",
      "unverified",
      "portal",
      "visitor",
    ] as const) {
      expect(trustLabel(trust)).not.toBe("");
      expect(trustExplanation(trust)).toMatch(/\.$/);
    }
  });
});
