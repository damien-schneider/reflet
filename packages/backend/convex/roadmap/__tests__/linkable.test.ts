/// <reference types="vite/client" />
import { describe, expect, test } from "vitest";
import { api, internal } from "../../_generated/api";
import type { Doc } from "../../_generated/dataModel";
import {
  ADMIN,
  setupRelease,
} from "../../changelog/announcements/__tests__/release.fixtures";
import { seedFeedback } from "../../test.fixtures";

const setup = async (request: Partial<Doc<"feedback">>) => {
  const { as, organizationId, releaseId, t } = await setupRelease();
  const { feedbackId, milestoneId } = await t.run(async (ctx) => ({
    feedbackId: await seedFeedback(ctx, organizationId, request),
    milestoneId: await ctx.db.insert("milestones", {
      color: "blue",
      createdAt: Date.now(),
      isPublic: true,
      name: "Spring",
      order: 0,
      organizationId,
      status: "active",
      timeHorizon: "now",
      updatedAt: Date.now(),
    }),
  }));
  const admin = as(ADMIN);
  const { linkFeedback } = api.changelog.feedback_links;
  const { addFeedback } = api.organizations.milestone_actions;
  const { linkReleaseFeedback } = internal.admin_api.releases;
  const { linkMilestoneFeedback } = internal.admin_api.milestones;
  const viaApi = { feedbackId, organizationId };
  return {
    attempts: {
      "a milestone": () =>
        admin.mutation(addFeedback, { feedbackId, milestoneId }),
      "a milestone through the API": () =>
        t.mutation(linkMilestoneFeedback, {
          ...viaApi,
          action: "link",
          milestoneId,
        }),
      "a release": () =>
        admin.mutation(linkFeedback, { feedbackId, releaseId }),
      "a release through the API": () =>
        t.mutation(linkReleaseFeedback, {
          ...viaApi,
          action: "link",
          releaseId,
        }),
    },
    feedbackId,
    t,
    unlink: () =>
      t.mutation(linkReleaseFeedback, {
        ...viaApi,
        action: "unlink",
        releaseId,
      }),
  };
};

const PLACES = [
  "a release",
  "a milestone",
  "a release through the API",
  "a milestone through the API",
] as const;

describe.each(PLACES)("adding a request to %s", (place) => {
  test("refuses one in the trash", async () => {
    const { attempts } = await setup({ deletedAt: Date.now() });

    await expect(attempts[place]()).rejects.toThrow(
      "This request is in the trash. Restore it first."
    );
  });

  test("refuses one merged into another", async () => {
    const { attempts } = await setup({ isMerged: true });

    await expect(attempts[place]()).rejects.toThrow(
      "This request was merged into another one. Add that one instead."
    );
  });
});

test("a request deleted after it was linked can still be taken off", async () => {
  const { attempts, feedbackId, t, unlink } = await setup({});
  await attempts["a release"]();
  await t.run((ctx) => ctx.db.patch(feedbackId, { deletedAt: Date.now() }));

  await unlink();

  const links = await t.run((ctx) =>
    ctx.db
      .query("releaseFeedback")
      .withIndex("by_feedback", (q) => q.eq("feedbackId", feedbackId))
      .collect()
  );
  expect(links).toEqual([]);
});
