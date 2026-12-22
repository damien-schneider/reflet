/// <reference types="vite/client" />
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "../../_generated/api";
import type { Doc, Id } from "../../_generated/dataModel";
import { seedOrganization } from "../../test.fixtures";
import { setupTest } from "../../test.helpers";

const DOMAIN = "feedback.example.com";
const TOKEN = "a".repeat(64);
const DAY = 24 * 60 * 60 * 1000;
const NOW = Date.UTC(2026, 5, 1);
/** Every transaction moves its clock on a little. This means "within 50 ms". */
const CLOCK_DRIFT = -2;
const OWNER = { _id: "user_owner", email: "owner@example.com" };

interface VercelCall {
  method: string;
  url: string;
}

/** Vercel knows `onProject`, and the TXT record holds the owner's token. */
const stubNetwork = (onProject: string[] = []) => {
  const calls: VercelCall[] = [];
  const domains = new Set(onProject);
  vi.stubGlobal(
    "fetch",
    vi.fn((input: URL | string, init?: RequestInit) => {
      const url = String(input);
      const method = init?.method ?? "GET";
      calls.push({ method, url });
      if (url.startsWith("https://cloudflare-dns.com/")) {
        return Promise.resolve(
          Response.json({ Answer: [{ data: `"${TOKEN}"`, type: 16 }] })
        );
      }
      if (url.includes("/config")) {
        return Promise.resolve(Response.json({ misconfigured: false }));
      }
      if (method === "POST" && !url.includes("/verify")) {
        const isKnown = domains.has(DOMAIN);
        domains.add(DOMAIN);
        return Promise.resolve(
          isKnown
            ? Response.json(
                {
                  error: {
                    code: "domain_already_in_use",
                    message: "It’s already in use by your project.",
                  },
                },
                { status: 409 }
              )
            : Response.json({ name: DOMAIN, verified: true })
        );
      }
      return Promise.resolve(Response.json({ name: DOMAIN, verified: true }));
    })
  );
  const removals = () => calls.filter(({ method }) => method === "DELETE");
  return { removals };
};

const setup = async () => {
  const t = setupTest({
    authUsers: [OWNER],
    stripeSubscriptionStatus: "active",
  });
  const addWorkspace = (slug: string, fields: Partial<Doc<"organizations">>) =>
    t.run(async (ctx) => {
      const organizationId = await seedOrganization(ctx, {
        name: slug,
        slug,
        ...fields,
      });
      await ctx.db.insert("organizationMembers", {
        createdAt: NOW,
        organizationId,
        role: "owner",
        userId: OWNER._id,
      });
      return organizationId;
    });
  const read = (id: Id<"organizations">) => t.run((ctx) => ctx.db.get(id));
  const claim = async (organizationId: Id<"organizations">) => {
    await t
      .withIdentity({ sessionId: OWNER._id, subject: OWNER._id })
      .mutation(api.domains.publicMutations.addDomain, {
        domain: DOMAIN,
        organizationId,
      });
  };
  return { addWorkspace, claim, read, t };
};

beforeEach(() => {
  vi.useFakeTimers({ now: NOW });
  vi.stubEnv("VERCEL_API_TOKEN", "token");
  vi.stubEnv("VERCEL_PROJECT_ID", "project");
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

const pendingClaim = {
  customDomain: DOMAIN,
  customDomainPendingSince: NOW,
  customDomainStatus: "pending_verification",
} as const;

const provenDomain = {
  customDomain: DOMAIN,
  customDomainChallengeToken: TOKEN,
  customDomainStatus: "active",
} as const;

describe("a claim nobody proved", () => {
  test.each([
    "pending_verification",
    "invalid_configuration",
    "error",
  ] as const)(
    "does not keep the owner away while %s",
    async (customDomainStatus) => {
      stubNetwork([DOMAIN]);
      const { addWorkspace, claim, read, t } = await setup();
      await addWorkspace("squatter", { ...pendingClaim, customDomainStatus });
      const owner = await addWorkspace("owner", {});

      await claim(owner);
      await t.finishAllScheduledFunctions(vi.runAllTimers);

      expect(await read(owner)).toMatchObject({
        customDomain: DOMAIN,
        customDomainError: expect.stringContaining("Ownership not verified"),
        customDomainPendingSince: expect.closeTo(NOW, CLOCK_DRIFT),
        customDomainStatus: "pending_verification",
      });
    }
  );

  test("goes away once somebody proves the domain", async () => {
    stubNetwork();
    const { addWorkspace, read, t } = await setup();
    const squatter = await addWorkspace("squatter", {
      ...pendingClaim,
      customDomainChallengeToken: "b".repeat(64),
    });
    const owner = await addWorkspace("owner", {
      ...pendingClaim,
      customDomainChallengeToken: TOKEN,
    });
    const verify = (organizationId: Id<"organizations">) =>
      t.action(internal.domains.actions.verifyDomainAction, {
        domain: DOMAIN,
        organizationId,
      });

    await verify(squatter);
    expect((await read(squatter))?.customDomainStatus).toBe(
      "pending_verification"
    );
    await verify(owner);

    const proven = await read(owner);
    expect(proven?.customDomainStatus).toBe("active");
    expect(proven?.customDomainPendingSince).toBeUndefined();
    const lost = await read(squatter);
    expect(lost?.customDomain).toBeUndefined();
    expect(lost?.customDomainStatus).toBeUndefined();
    expect(lost?.customDomainChallengeToken).toBeUndefined();
  });

  test("leaves the domain on Vercel while somebody else still claims it", async () => {
    const vercel = stubNetwork();
    const { addWorkspace, read, t } = await setup();
    const first = await addWorkspace("first", pendingClaim);
    const second = await addWorkspace("second", pendingClaim);
    const remove = (organizationId: Id<"organizations">) =>
      t.action(internal.domains.actions.removeDomainAction, {
        domain: DOMAIN,
        organizationId,
      });

    await remove(first);
    expect((await read(first))?.customDomain).toBeUndefined();
    expect((await read(second))?.customDomain).toBe(DOMAIN);
    expect(vercel.removals()).toEqual([]);

    await remove(second);
    expect(vercel.removals()).toHaveLength(1);
  });
});

describe("a proven domain", () => {
  test("keeps other workspaces away and still opens its portal", async () => {
    stubNetwork();
    const { addWorkspace, claim, t } = await setup();
    await addWorkspace("squatter", pendingClaim);
    await addWorkspace("owner", provenDomain);
    const other = await addWorkspace("other", {});

    await expect(claim(other)).rejects.toThrow(
      "This domain is already in use by another workspace."
    );
    const portal = await t.query(api.domains.queries.getByCustomDomain, {
      domain: DOMAIN,
    });
    expect(portal?.slug).toBe("owner");
  });

  test("gets a new week when it stops working", async () => {
    const { addWorkspace, read, t } = await setup();
    const owner = await addWorkspace("owner", provenDomain);
    await t.mutation(internal.domains.internal.updateDomainStatus, {
      domain: DOMAIN,
      error: "DNS is gone",
      organizationId: owner,
      status: "invalid_configuration",
    });
    expect((await read(owner))?.customDomainPendingSince).toBeCloseTo(
      NOW,
      CLOCK_DRIFT
    );
  });
});

describe("the daily clean-up of claims", () => {
  test("drops claims nobody proved in a week, and nothing else", async () => {
    const vercel = stubNetwork();
    const { addWorkspace, read, t } = await setup();
    const old = await addWorkspace("old", {
      ...pendingClaim,
      customDomainPendingSince: NOW - 8 * DAY,
    });
    const recent = await addWorkspace("recent", {
      ...pendingClaim,
      customDomain: "recent.example.com",
      customDomainPendingSince: NOW - 6 * DAY,
    });
    const active = await addWorkspace("active", {
      ...provenDomain,
      customDomain: "active.example.com",
    });

    await t.mutation(internal.domains.claims.dropUnproven, {});
    await t.finishAllScheduledFunctions(vi.runAllTimers);

    expect((await read(old))?.customDomain).toBeUndefined();
    expect((await read(recent))?.customDomain).toBe("recent.example.com");
    expect((await read(active))?.customDomain).toBe("active.example.com");
    expect(vercel.removals().map(({ url }) => url)).toEqual([
      expect.stringContaining(DOMAIN),
    ]);
  });

  test("claims from before the date existed start their week at the backfill", async () => {
    stubNetwork();
    const { addWorkspace, read, t } = await setup();
    const old = await addWorkspace("old", {
      ...pendingClaim,
      customDomainPendingSince: undefined,
    });
    const active = await addWorkspace("active", provenDomain);
    const fill = () =>
      t.mutation(internal.domains.backfill.pending_since.run, {});

    await t.mutation(internal.domains.claims.dropUnproven, {});
    expect((await read(old))?.customDomain).toBe(DOMAIN);

    await fill();
    vi.setSystemTime(NOW + DAY);
    await fill();
    expect((await read(old))?.customDomainPendingSince).toBeCloseTo(
      NOW,
      CLOCK_DRIFT
    );
    expect((await read(active))?.customDomainPendingSince).toBeUndefined();
  });
});
