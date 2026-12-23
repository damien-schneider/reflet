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
  const request = (title: string) =>
    t.run((ctx) => seedFeedback(ctx, organizationId, { title }));
  return { ...org, link, request };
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
      "A release holds up to 200 requests"
    );
  });

  test("is for admins, and for requests of the same workspace", async () => {
    const { feedbackId, link, t } = await setup();
    const foreign = await t.run(async (ctx) =>
      seedFeedback(ctx, await seedOrganization(ctx, { slug: "other" }))
    );

    await expect(link(foreign)).rejects.toThrow(
      "This request no longer exists"
    );
    for (const user of [MEMBER, OUTSIDER]) {
      await expect(link(feedbackId, user)).rejects.toThrow();
    }
  });
});
