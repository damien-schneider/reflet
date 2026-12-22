/// <reference types="vite/client" />
import { describe, expect, test } from "vitest";
import { api } from "../../../_generated/api";
import type { Id } from "../../../_generated/dataModel";
import { seedFeedback, seedOrganization } from "../../../test.fixtures";
import {
  ADMIN,
  MEMBER,
  OUTSIDER,
  setupRelease,
} from "../../announcements/__tests__/release.fixtures";

const setup = async () => {
  const org = await setupRelease();
  const { as, organizationId, releaseId, t } = org;
  const link = (feedbackId: Id<"feedback">, user = ADMIN) =>
    as(user).mutation(api.changelog.feedback_links.linkFeedback, {
      feedbackId,
      newStatus: "completed",
      releaseId,
    });
  const titles = async (search?: string, user = ADMIN) =>
    (
      await as(user).query(api.changelog.feedback_links.getAvailableFeedback, {
        excludeReleaseId: releaseId,
        organizationId,
        search,
      })
    ).map(({ title }) => title);
  const request = (title: string) =>
    t.run((ctx) => seedFeedback(ctx, organizationId, { title }));
  return { ...org, link, request, titles };
};

describe("choosing which requests a release was written for", () => {
  test("linking twice keeps one link, and a release that is online moves the request", async () => {
    const { feedbackId, link, releaseId, t } = await setup();
    await t.run((ctx) => ctx.db.patch(releaseId, { publishedAt: Date.now() }));

    const first = await link(feedbackId);

    expect(await link(feedbackId)).toBe(first);
    expect((await t.run((ctx) => ctx.db.get(feedbackId)))?.status).toBe(
      "completed"
    );
  });

  test("offers requests no other release carries, by title when searching", async () => {
    const { organizationId, request, t, titles } = await setup();
    await request("Export to CSV");
    const shipped = await request("Export to PDF");
    await t.run(async (ctx) => {
      const releaseId = await ctx.db.insert("releases", {
        createdAt: Date.now(),
        organizationId,
        title: "Another release",
        updatedAt: Date.now(),
      });
      await ctx.db.insert("releaseFeedback", {
        createdAt: Date.now(),
        feedbackId: shipped,
        releaseId,
      });
    });

    expect(await titles()).toEqual(["Export to CSV", "Dark mode"]);
    expect(await titles("export")).toEqual(["Export to CSV"]);
  });

  test("a release takes no more than 200 requests", async () => {
    const { link, organizationId, releaseId, request, t } = await setup();
    await t.run(async (ctx) => {
      for (let index = 1; index < 200; index++) {
        await ctx.db.insert("releaseFeedback", {
          createdAt: Date.now(),
          feedbackId: await seedFeedback(ctx, organizationId),
          releaseId,
        });
      }
    });

    await expect(link(await request("One too many"))).rejects.toThrow(
      "A release can carry at most 200 requests"
    );
  });

  test("is for admins, and for requests of the same workspace", async () => {
    const { feedbackId, link, t, titles } = await setup();
    const foreign = await t.run(async (ctx) =>
      seedFeedback(ctx, await seedOrganization(ctx, { slug: "other" }))
    );

    await expect(link(foreign)).rejects.toThrow(
      "The request and the release must be in the same workspace"
    );
    for (const user of [MEMBER, OUTSIDER]) {
      await expect(link(feedbackId, user)).rejects.toThrow();
      expect(await titles(undefined, user)).toEqual([]);
    }
  });
});
