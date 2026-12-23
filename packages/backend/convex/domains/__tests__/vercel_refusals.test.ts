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

const RECORD = {
  domain: "_vercel.example.com",
  reason: "pending_domain_verification",
  type: "TXT",
  value: "vc-domain-verify=feedback.example.com,abc",
};

/** One answer for each kind of request, the last one for everything else. */
const vercelRoutes = (
  route: (request: string) => { body: unknown; status: number }
) => {
  const requests: string[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: URL | string, init?: RequestInit) => {
      const request = `${init?.method ?? "GET"} ${String(url)}`;
      requests.push(request);
      const { body, status } = route(request);
      return Response.json(body, { status });
    })
  );
  return requests;
};

test.each([
  ["missing_txt_record", "no_txt"],
  ["existing_project_domain", "in_use"],
])(
  "the record Vercel asks for stays on the page after %s",
  async (code, problem) => {
    vercelRoutes((request) =>
      request.includes("/verify")
        ? { body: { error: { code, message: "" } }, status: 400 }
        : { body: { verification: [RECORD], verified: false }, status: 200 }
    );
    const { args, read, t } = await setupOrg();

    await t.action(internal.domains.actions.addDomainAction, args);
    expect(await read()).toMatchObject({
      customDomainError: problem,
      customDomainVerification: [RECORD],
    });

    vi.setSystemTime(Date.now() + 5 * 60 * 1000);
    await t.action(internal.domains.crons.checkPendingDomains, {});
    expect((await read())?.customDomainVerification).toEqual([RECORD]);
  }
);

test("a removal that failed is tried again, the domain never comes back", async () => {
  let isDown = true;
  const requests = vercelRoutes(() =>
    isDown
      ? { body: { error: { code: "internal", message: "" } }, status: 500 }
      : { body: {}, status: 200 }
  );
  const { args, read, t } = await setupOrg();
  await t.action(internal.domains.actions.removeDomainAction, args);
  expect((await read())?.customDomainError).toBe("not_removed");

  isDown = false;
  vi.setSystemTime(Date.now() + 5 * 60 * 1000);
  await t.action(internal.domains.crons.checkPendingDomains, {});

  expect((await read())?.customDomain).toBeUndefined();
  expect(requests.filter((request) => request.startsWith("POST"))).toEqual([]);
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
