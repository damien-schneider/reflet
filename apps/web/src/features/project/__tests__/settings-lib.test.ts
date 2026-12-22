import { describe, expect, it } from "vitest";
import {
  isPaymentFailing,
  planSummary,
  usageLevel,
} from "@/features/project/lib/billing-facts";
import type { DomainSettings } from "@/features/project/lib/domain-facts";
import {
  cleanDomain,
  domainRecords,
  isDomain,
} from "@/features/project/lib/domain-facts";
import { changesFrom, hasChanges } from "@/features/project/lib/draft-changes";
import type { GeneralValues } from "@/features/project/lib/general-values";
import {
  findGeneralErrors,
  parseStaleDays,
  startingStages,
  toAddressMessage,
  toGeneralValues,
  toSlugDraft,
  trimSlug,
} from "@/features/project/lib/general-values";

const YEAR_AWAY = Date.now() + 365 * 86_400_000;

const values = (edits: Partial<GeneralValues> = {}): GeneralValues => ({
  ...toGeneralValues(
    {
      feedbackSettings: undefined,
      isPublic: false,
      name: "Acme",
      slug: "acme",
    },
    undefined
  ),
  ...edits,
});

describe("unsaved changes", () => {
  it("counts only what differs from the saved values", () => {
    const saved = { days: ["mon"], name: "Acme" };
    expect(changesFrom(saved, { name: "Acme" })).toEqual({});
    expect(changesFrom(saved, { days: ["mon"], name: "Apex" })).toEqual({
      name: "Apex",
    });
    expect(hasChanges({})).toBe(false);
    expect(hasChanges({ name: "Apex" })).toBe(true);
  });
});

describe("the address of a workspace", () => {
  it("can be typed word by word, and loses its edges on saving", () => {
    expect(toSlugDraft("Acme Labs ")).toBe("acme-labs-");
    expect(trimSlug("-acme-labs-")).toBe("acme-labs");
    expect(toSlugDraft("a".repeat(60))).toHaveLength(48);
  });

  it("turns the refusals of the API into words for a person", () => {
    expect(toAddressMessage("This slug is already taken")).toBe(
      "Another workspace already uses this address."
    );
    expect(toAddressMessage("This slug is reserved")).toContain("needs this");
    expect(toAddressMessage("Something else")).toBe("Something else");
  });
});

describe("what cannot be saved", () => {
  it("asks for a name and an address of two characters", () => {
    expect(findGeneralErrors(values())).toEqual({});
    expect(findGeneralErrors(values({ name: "  ", slug: "-a-" }))).toEqual({
      name: "Give the workspace a name.",
      slug: "Use at least two letters or numbers.",
    });
  });

  it("checks the days only while the cleanup is on", () => {
    expect(findGeneralErrors(values({ staleDays: "x" }))).toEqual({});
    expect(
      findGeneralErrors(values({ staleDays: "0", staleEnabled: true }))
        .staleDays
    ).toContain("whole number");
    expect(parseStaleDays("3650")).toBe(3650);
    expect(parseStaleDays("3651")).toBeNull();
    expect(parseStaleDays("1.5")).toBeNull();
  });
});

it("offers each unfinished stage once, by its own name", () => {
  const stages = [
    { _id: "a", name: "Ideas", order: 0, semanticStatus: "open" },
    { _id: "b", name: "More ideas", order: 1, semanticStatus: "open" },
    { _id: "c", name: "Live", order: 2, semanticStatus: "completed" },
  ] as const;
  expect(startingStages(stages, "open")).toEqual([
    { label: "Ideas", value: "open" },
  ]);
  expect(startingStages(stages, "completed")).toHaveLength(2);
});

describe("billing", () => {
  const subscription = {
    cancelAt: undefined,
    cancelAtPeriodEnd: false,
    currentPeriodEnd: YEAR_AWAY,
    priceId: "price_pro",
    status: "active",
  };

  it("says what the plan does next", () => {
    expect(planSummary({ subscription: null, tier: "free" })).toContain("Free");
    expect(planSummary({ subscription: null, tier: "pro" })).toBe(
      "This workspace is on Pro."
    );
    expect(planSummary({ subscription, tier: "pro" })).toContain(
      "It renews on"
    );
    expect(
      planSummary({
        subscription: { ...subscription, cancelAtPeriodEnd: true },
        tier: "pro",
      })
    ).toContain("then goes back to Free");
  });

  it("tells a refused card from a choice to stop", () => {
    expect(
      isPaymentFailing({
        subscription: { ...subscription, status: "past_due" },
        tier: "free",
      })
    ).toBe(true);
    expect(
      isPaymentFailing({
        subscription: { ...subscription, status: "canceled" },
        tier: "free",
      })
    ).toBe(false);
  });

  it("warns from four fifths of a limit", () => {
    expect(usageLevel(79, 100)).toBe("ok");
    expect(usageLevel(80, 100)).toBe("near");
    expect(usageLevel(100, 100)).toBe("full");
  });
});

describe("a custom domain", () => {
  const settings: DomainSettings = {
    customDomain: undefined,
    customDomainChallengeToken: undefined,
    customDomainError: undefined,
    customDomainLastCheckedAt: undefined,
    customDomainStatus: undefined,
    customDomainVerification: undefined,
    isPublic: true,
    slug: "acme",
  };

  it("is read from a whole address", () => {
    expect(cleanDomain(" https://Feedback.Acme.com/roadmap ")).toBe(
      "feedback.acme.com"
    );
    expect(isDomain("feedback.acme.com")).toBe(true);
    expect(isDomain("acme")).toBe(false);
    expect(isDomain("-acme.com")).toBe(false);
  });

  it("lists every record to add, and none without a domain", () => {
    expect(
      domainRecords({
        ...settings,
        customDomain: "feedback.acme.com",
        customDomainChallengeToken: "token",
        customDomainStatus: "pending_verification",
        customDomainVerification: [
          { domain: "_vercel.acme.com", type: "TXT", value: "vc" },
        ],
      }).map(({ name, type }) => `${type} ${name}`)
    ).toEqual([
      "CNAME feedback.acme.com",
      "TXT _reflet-challenge.feedback.acme.com",
      "TXT _vercel.acme.com",
    ]);
    expect(domainRecords(settings)).toEqual([]);
  });
});
