import { expect, test } from "vitest";
import { api } from "../../_generated/api";
import { seedFeedback } from "../../test.fixtures";
import { setupWorkspace } from "./workspace.fixtures";

const setup = async () => {
  const workspace = await setupWorkspace();
  const { organizationId, t } = workspace;
  const feedbackId = await t.run((ctx) => seedFeedback(ctx, organizationId));
  const screenshotId = await t.run(async (ctx) => {
    await ctx.db.patch(organizationId, { isPublic: true });
    await ctx.db.patch(feedbackId, { isApproved: true });
    return await ctx.db.insert("feedbackScreenshots", {
      captureSource: "upload",
      createdAt: Date.now(),
      feedbackId,
      filename: "capture.png",
      mimeType: "image/png",
      organizationId,
      pageUrl: "https://app.customer.test/invoices/42",
      size: 5,
      storageId: await ctx.storage.store(new Blob(["image"])),
    });
  });
  return { ...workspace, feedbackId, screenshotId };
};

test("the team sees the screen a customer captured", async () => {
  const { feedbackId, member, screenshotId } = await setup();
  const screenshots = await member.query(
    api.feedback.screenshots.getByFeedback,
    { feedbackId }
  );
  expect(screenshots.map((screenshot) => screenshot._id)).toEqual([
    screenshotId,
  ]);
});

test("a visitor who can read the request never gets the captured screen", async () => {
  const { feedbackId, t } = await setup();
  expect(
    await t.query(api.feedback.screenshots.getByFeedback, { feedbackId })
  ).toEqual([]);
});
