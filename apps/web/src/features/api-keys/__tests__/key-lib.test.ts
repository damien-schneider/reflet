import { describe, expect, it } from "vitest";
import {
  parseDomain,
  summarizeDomains,
} from "@/features/api-keys/lib/key-domains";
import type { WorkspaceKey } from "@/features/api-keys/lib/key-facts";
import {
  isNewKey,
  keyLastUsed,
  keyOrigin,
} from "@/features/api-keys/lib/key-facts";
import { toId } from "@/lib/convex-helpers";

const NOW = new Date(2026, 2, 12, 15, 0).getTime();
const HOUR = 3_600_000;

const facts = (edits: Partial<WorkspaceKey>): WorkspaceKey => ({
  allowedDomains: undefined,
  apiKeyId: toId("organizationApiKeys", "key"),
  canDelete: true,
  createdAt: NOW - HOUR,
  deactivatedAt: null,
  isActive: true,
  lastUsedAt: undefined,
  name: "Website",
  publicKey: "fb_pub_1",
  rateLimit: undefined,
  secretCreatedAt: NOW - HOUR,
  source: "dashboard",
  tagId: undefined,
  ...edits,
});

describe("the domains of a key", () => {
  it.each([
    ["https://App.Acme.com/pricing?a=1", "app.acme.com"],
    ["  *.acme.com ", "*.acme.com"],
    ["localhost:3000", "localhost:3000"],
  ])("reads %s as %s", (text, domain) => {
    expect(parseDomain(text, [])).toEqual({ domain });
  });

  it.each(["", "acme", "ftp://acme.com", "a b.com", "*.*.com"])(
    "refuses %j and says what to write",
    (text) => {
      expect(parseDomain(text, []).error).toContain("example.com");
    }
  );

  it("does not add a domain twice", () => {
    expect(parseDomain("https://acme.com", ["acme.com"]).error).toBe(
      "acme.com is already on the list."
    );
  });

  it("names two domains and counts the others", () => {
    expect(summarizeDomains(["a.com", "b.com"])).toBe("a.com, b.com");
    expect(summarizeDomains(["a.com", "b.com", "c.com", "d.com"])).toBe(
      "a.com, b.com +2"
    );
  });
});

describe("what a row says about a key", () => {
  it("tells since when a key is off before anything else", () => {
    expect(
      keyOrigin(
        facts({
          deactivatedAt: new Date(2026, 1, 3).getTime(),
          isActive: false,
          source: "cli",
        }),
        NOW
      )
    ).toBe("Off since Feb 3");
  });

  it("calls a key new only until it is used, and for a day", () => {
    expect(isNewKey(facts({}), NOW)).toBe(true);
    expect(isNewKey(facts({ lastUsedAt: NOW }), NOW)).toBe(false);
    expect(isNewKey(facts({ createdAt: NOW - 25 * HOUR }), NOW)).toBe(false);
    expect(isNewKey(facts({ isActive: false }), NOW)).toBe(false);
  });

  it("says when it was last used", () => {
    expect(keyLastUsed(facts({}), NOW)).toBe("Never");
    expect(keyLastUsed(facts({ lastUsedAt: NOW - HOUR }), NOW)).toBe(
      "Today, 2:00 pm"
    );
  });
});
