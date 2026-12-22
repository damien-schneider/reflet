/// <reference types="vite/client" />
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { api } from "../../_generated/api";
import type { Doc } from "../../_generated/dataModel";
import { seedFeedback, seedOrganization } from "../../test.fixtures";
import { setupTest } from "../../test.helpers";

const MEMBER = { _id: "user_member", email: "member@example.com" };
const OUTSIDER = { _id: "user_outsider", email: "outsider@example.com" };
const SITE_URL = "https://reflet.app";
const DAY_MS = 24 * 60 * 60 * 1000;

const setup = async (organization: Partial<Doc<"organizations">> = {}) => {
  const t = setupTest({ authUsers: [MEMBER, OUTSIDER] });
  const organizationId = await t.run(async (ctx) => {
    const id = await seedOrganization(ctx, organization);
    await ctx.db.insert("organizationMembers", {
      createdAt: Date.now(),
      organizationId: id,
      role: "member",
      userId: MEMBER._id,
    });
    return id;
  });
  const request = (overrides: Partial<Doc<"feedback">> = {}) =>
    t.run((ctx) => seedFeedback(ctx, organizationId, overrides));
  const release = (overrides: Partial<Doc<"releases">>) =>
    t.run((ctx) =>
      ctx.db.insert("releases", {
        createdAt: Date.now(),
        description: "",
        organizationId,
        title: "Release",
        updatedAt: Date.now(),
        ...overrides,
      })
    );
  const summaryFor = (userId: string) =>
    t
      .withIdentity({ sessionId: userId, subject: userId })
      .query(api.roadmap.summary.get, { organizationId });
  return { organizationId, release, request, summaryFor, t };
};

beforeEach(() => {
  vi.stubEnv("SITE_URL", SITE_URL);
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("roadmap summary", () => {
  test("counts what is on the board, what waits for a decision and what anybody can see", async () => {
    const { request, summaryFor, t } = await setup();
    await request();
    await request({ status: "under_review" });
    await request({ status: "planned" });
    await request({ isInternal: true, status: "in_progress" });
    await request({ isApproved: false });
    await request({ deletedAt: Date.now() });
    await request({ isMerged: true });
    await request({ isApproved: false, publicationRejectedAt: Date.now() });
    await t.run(async (ctx) =>
      seedFeedback(ctx, await seedOrganization(ctx, { slug: "other" }))
    );

    expect(await summaryFor(MEMBER._id)).toEqual({
      awaitingDecision: 3,
      isPartial: false,
      isPublic: true,
      next: null,
      onBoard: 5,
      publicCount: 3,
      publicUrl: `${SITE_URL}/acme/roadmap`,
    });
  });

  test("names the next scheduled release by its most wanted request", async () => {
    const { release, request, summaryFor, t } = await setup();
    const scheduledPublishAt = Date.now() + DAY_MS;
    await release({
      title: "Later",
      scheduledPublishAt: Date.now() + 9 * DAY_MS,
    });
    await release({ title: "Somewhere in the drafts" });
    const releaseId = await release({
      scheduledPublishAt,
      title: "Night shift",
      version: "4.2",
    });
    const wanted = [
      await request({ title: "Tidy menus", voteCount: 2 }),
      await request({ title: "Dark mode", voteCount: 41 }),
    ];
    await t.run(async (ctx) => {
      for (const feedbackId of wanted) {
        await ctx.db.insert("releaseFeedback", {
          createdAt: Date.now(),
          feedbackId,
          releaseId,
        });
      }
    });

    expect((await summaryFor(MEMBER._id))?.next).toEqual({
      id: releaseId,
      requestTitle: "Dark mode",
      scheduledPublishAt,
      title: "Night shift",
      version: "4.2",
    });
  });

  test("a private workspace has no public page and no public requests", async () => {
    const { request, summaryFor } = await setup({ isPublic: false });
    await request();

    expect(await summaryFor(MEMBER._id)).toMatchObject({
      isPublic: false,
      onBoard: 1,
      publicCount: 0,
      publicUrl: null,
    });
  });

  test("points at the workspace's own domain once it is active", async () => {
    const { summaryFor } = await setup({
      customDomain: "ideas.acme.com",
      customDomainStatus: "active",
    });

    expect((await summaryFor(MEMBER._id))?.publicUrl).toBe(
      "https://ideas.acme.com/roadmap"
    );
  });

  test("only members of the workspace read it", async () => {
    const { organizationId, summaryFor, t } = await setup();

    await expect(summaryFor(OUTSIDER._id)).rejects.toThrow(
      "You don't have access to this organization"
    );
    await expect(
      t.query(api.roadmap.summary.get, { organizationId })
    ).rejects.toThrow("Not authenticated");
  });
});
