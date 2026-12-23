/// <reference types="vite/client" />
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { internal } from "../../_generated/api";
import { setupTest } from "../../test.helpers";
import { readDomainProblem } from "../domain_problem";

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
  vi.useFakeTimers();
  vi.spyOn(console, "error").mockReturnValue(undefined);
  vi.stubEnv("VERCEL_API_TOKEN", "token");
  vi.stubEnv("VERCEL_PROJECT_ID", "project");
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

test("a domain Vercel refuses says why, instead of waiting forever", async () => {
  vercelAnswers(409, {
    error: { code: "domain_already_in_use", message: "Domain is taken" },
  });
  const { args, read, t } = await setupOrg();

  await t.action(internal.domains.actions.addDomainAction, args);

  const org = await read();
  expect(org?.customDomainStatus).toBe("error");
  expect(org?.customDomainError).toBe("in_use");
});

test("checking a refused domain asks Vercel for it again", async () => {
  vercelAnswers(409, {
    error: { code: "domain_already_in_use", message: "Domain is taken" },
  });
  const { args, read, t } = await setupOrg();
  await t.action(internal.domains.actions.addDomainAction, args);
  // The other site let go of it.
  vercelAnswers(200, { misconfigured: true, verified: true });

  await t.action(internal.domains.crons.checkPendingDomains, {});
  expect((await read())?.customDomainStatus).toBe("error");

  vi.setSystemTime(Date.now() + 5 * 60 * 1000);
  await t.action(internal.domains.crons.checkPendingDomains, {});

  expect(await read()).toMatchObject({
    customDomainError: "no_cname",
    customDomainStatus: "invalid_configuration",
  });
});

test("a missing record at Vercel is a step to do, not an error", async () => {
  vercelAnswers(400, {
    error: { code: "missing_txt_record", message: "No TXT record" },
  });
  const { args, read, t } = await setupOrg();

  await t.action(internal.domains.actions.verifyDomainAction, args);

  expect(await read()).toMatchObject({
    customDomainError: "no_txt",
    customDomainStatus: "pending_verification",
  });
});

test("the host’s own words, stored before the codes, are not shown", () => {
  expect(readDomainProblem("Failed to add domain to Vercel")).toBe(
    "unavailable"
  );
  expect(readDomainProblem("in_use")).toBe("in_use");
  expect(readDomainProblem(undefined)).toBeUndefined();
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
  expect(org?.customDomainError).toBe("not_removed");
});
