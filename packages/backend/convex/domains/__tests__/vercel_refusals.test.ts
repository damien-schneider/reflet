/// <reference types="vite/client" />
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { internal } from "../../_generated/api";
import { setupTest } from "../../test.helpers";

const DOMAIN = "feedback.example.com";

const vercelAnswers = (status: number, body: unknown) => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Response.json(body, { status }))
  );
};

const setupOrg = async () => {
  const t = setupTest();
  const organizationId = await t.run((ctx) =>
    ctx.db.insert("organizations", {
      createdAt: Date.now(),
      customDomain: DOMAIN,
      customDomainStatus: "pending_verification",
      isPublic: true,
      name: "Org",
      slug: "org",
      subscriptionStatus: "active",
      subscriptionTier: "pro",
    })
  );
  const read = () => t.run((ctx) => ctx.db.get(organizationId));
  return { args: { domain: DOMAIN, organizationId }, read, t };
};

beforeEach(() => {
  vi.stubEnv("VERCEL_API_TOKEN", "token");
  vi.stubEnv("VERCEL_PROJECT_ID", "project");
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

test("a domain Vercel refuses shows why, instead of waiting forever", async () => {
  vercelAnswers(409, {
    error: { code: "domain_already_in_use", message: "Domain is taken" },
  });
  const { args, read, t } = await setupOrg();

  await t.action(internal.domains.actions.addDomainAction, args);

  const org = await read();
  expect(org?.customDomainStatus).toBe("error");
  expect(org?.customDomainError).toBe("Domain is taken");
});

test("a domain Vercel never had can still be removed", async () => {
  vercelAnswers(404, { error: { code: "not_found", message: "Not found" } });
  const { args, read, t } = await setupOrg();

  await t.action(internal.domains.actions.removeDomainAction, args);

  expect((await read())?.customDomain).toBeUndefined();
});

test("a removal Vercel refuses keeps the domain and says why", async () => {
  vercelAnswers(403, { error: { code: "forbidden", message: "Not allowed" } });
  const { args, read, t } = await setupOrg();

  await t.action(internal.domains.actions.removeDomainAction, args);

  const org = await read();
  expect(org?.customDomain).toBe(DOMAIN);
  expect(org?.customDomainError).toBe("Not allowed");
});
