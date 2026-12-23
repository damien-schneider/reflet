/// <reference types="vite/client" />
import { Readable } from "node:stream";
import { afterEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "../../_generated/api";
import { seedOrganization } from "../../test.fixtures";
import { setupTest } from "../../test.helpers";
import { formatWebsiteContext } from "../website_references";

const ADMIN = { _id: "user_admin", email: "admin@example.com" };
const dns = vi.hoisted(() => ({ lookup: vi.fn() }));
const https = vi.hoisted(() => ({ request: vi.fn() }));

vi.mock("node:dns/promises", () => dns);
vi.mock("node:https", () => https);

const setup = async () => {
  const t = setupTest({ authUsers: [ADMIN] });
  const organizationId = await t.run(async (ctx) => {
    const orgId = await seedOrganization(ctx);
    await ctx.db.insert("organizationMembers", {
      createdAt: Date.now(),
      organizationId: orgId,
      role: "owner",
      userId: ADMIN._id,
    });
    return orgId;
  });
  const admin = t.withIdentity({ sessionId: ADMIN._id, subject: ADMIN._id });
  return { admin, organizationId, t };
};

type Setup = Awaited<ReturnType<typeof setup>>;

/** Adds the page, reads it and returns what the workspace sees of it. */
const readPage = async (
  { admin, organizationId, t }: Setup,
  url = "https://docs.example.com/"
) => {
  const referenceId = await admin.mutation(
    api.integrations.website_references.create,
    { organizationId, url }
  );
  await t.action(internal.integrations.website_reference_scrape.scrapeWebsite, {
    referenceId,
  });
  const [page] = await admin.query(api.integrations.website_references.list, {
    organizationId,
  });
  return page;
};

/** DNS answers with `resolvedAddress`; the page itself returns `html`. */
const stubInternet = (
  resolvedAddress: string,
  html: string,
  statusCode = 200
) => {
  dns.lookup.mockResolvedValue([{ address: resolvedAddress, family: 4 }]);
  https.request.mockImplementation(
    (_url: URL, _options: unknown, onResponse: (page: Readable) => void) => ({
      end: () =>
        onResponse(
          Object.assign(Readable.from([Buffer.from(html)]), {
            headers: {},
            statusCode,
          })
        ),
      on: vi.fn(),
    })
  );
  return { pageRequests: () => https.request.mock.calls };
};

describe("website references", () => {
  afterEach(() => {
    vi.resetAllMocks();
  });

  test.each([
    "http://169.254.169.254/latest/meta-data/iam/security-credentials/",
    "http://localhost:3210/api",
    "http://backend:3210/",
  ])("rejects %s", async (url) => {
    const { admin, organizationId } = await setup();

    await expect(
      admin.mutation(api.integrations.website_references.create, {
        organizationId,
        url,
      })
    ).rejects.toThrow(/public/);
  });

  test("scrapes a public page", async () => {
    stubInternet("93.184.216.34", "<title>Docs</title><p>Hello</p>");
    const page = await readPage(await setup());
    expect(page).toMatchObject({ status: "success", title: "Docs" });
    expect(page).not.toHaveProperty("scrapedContent");
  });

  test("does not fetch a host that resolves to a private address", async () => {
    const setUp = await setup();
    const { pageRequests } = stubInternet("10.0.0.7", "internal secrets");
    const page = await readPage(setUp, "https://rebind.example.com/");

    expect(pageRequests()).toEqual([]);
    expect(page).toMatchObject({ problem: "not_public", status: "error" });
    const stored = await setUp.t.run((ctx) =>
      ctx.db.query("websiteReferences").first()
    );
    expect(stored?.scrapedContent).toBeUndefined();
  });

  test.each([
    [404, "not_found"],
    [403, "refused"],
    [500, "unreachable"],
  ])("a page that answers %i is %s", async (statusCode, problem) => {
    stubInternet("93.184.216.34", "Never read", statusCode);
    const page = await readPage(await setup());
    expect(page).toMatchObject({ problem, status: "error" });
  });

  test("a raw error text from before the codes is not shown", async () => {
    const { admin, organizationId, t } = await setup();
    await t.run((ctx) =>
      ctx.db.insert("websiteReferences", {
        createdAt: 0,
        errorMessage: "connect ECONNREFUSED 10.0.0.7",
        organizationId,
        status: "error",
        updatedAt: 0,
        url: "https://example.com",
      })
    );
    const [page] = await admin.query(api.integrations.website_references.list, {
      organizationId,
    });
    expect(page?.problem).toBe("unreachable");
  });

  test("keeps the query string that selects a page", async () => {
    const { admin, organizationId, t } = await setup();
    const referenceId = await admin.mutation(
      api.integrations.website_references.create,
      { organizationId, url: "https://example.com/help/?page=billing#top" }
    );

    const reference = await t.run((ctx) => ctx.db.get(referenceId));
    expect(reference?.url).toBe("https://example.com/help?page=billing");
  });

  test("a successful re-scrape clears the previous error", async () => {
    const { admin, organizationId, t } = await setup();
    stubInternet("93.184.216.34", "<title>Docs</title><p>Hello</p>");
    const referenceId = await admin.mutation(
      api.integrations.website_references.create,
      { organizationId, url: "https://docs.example.com/" }
    );
    await t.mutation(internal.integrations.website_references.updateStatus, {
      id: referenceId,
      problem: "unreachable",
      status: "error",
    });

    await t.action(
      internal.integrations.website_reference_scrape.scrapeWebsite,
      { referenceId }
    );

    const reference = await t.run((ctx) => ctx.db.get(referenceId));
    expect(reference?.status).toBe("success");
    expect(reference?.errorMessage).toBeUndefined();
  });

  test("the AI prompt context includes the scraped page text", () => {
    const context = formatWebsiteContext([
      {
        scrapedContent: "Refunds take 5 business days.",
        title: "Billing help",
        url: "https://example.com/help",
      },
    ]);
    expect(context).toContain("Billing help");
    expect(context).toContain("Refunds take 5 business days.");
  });
});
