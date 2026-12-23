/// <reference types="vite/client" />
import { expect, test } from "vitest";
import { api } from "../../_generated/api";
import type { Doc } from "../../_generated/dataModel";
import { enforceFeedbackLimit } from "../../feedback/submission_limits";
import { seedFeedback, seedOrganization } from "../../test.fixtures";
import { setupTest } from "../../test.helpers";

const OWNER = { _id: "user_owner", email: "owner@example.com" };

test("billing usage counts what is on the board or kept by the team", async () => {
  const t = setupTest({ authUsers: [OWNER] });
  const owner = t.withIdentity({ sessionId: OWNER._id, subject: OWNER._id });
  const { id: organizationId } = await owner.mutation(
    api.organizations.mutations.create,
    { name: "Acme", slug: "acme" }
  );
  const counted = [
    { isApproved: true },
    { isApproved: true, isMerged: false },
    { isApproved: false, isInternal: true },
  ];
  const free = [
    { isApproved: false },
    { aiJunk: 0.99, isApproved: false },
    { isApproved: true, isMerged: true },
    { deletedAt: Date.now(), isApproved: true },
    { deletedAt: Date.now(), isApproved: false, isInternal: true },
  ];
  await t.run(async (ctx) => {
    for (const request of [...counted, ...free]) {
      await seedFeedback(ctx, organizationId, request);
    }
  });

  const status = await owner.query(api.billing.queries.getStatus, {
    organizationId,
  });

  expect(status?.usage.feedback).toBe(counted.length);
});

test("a full trash and a long review queue do not slow the count down", async () => {
  const t = setupTest({ maxDocumentsRead: 100 });
  const organizationId = await t.run((ctx) => seedOrganization(ctx));
  const fill = (count: number, request: Partial<Doc<"feedback">> = {}) =>
    t.run(async (ctx) => {
      for (let index = 0; index < count; index++) {
        await seedFeedback(ctx, organizationId, request);
      }
    });
  await fill(150, { deletedAt: Date.now() });
  await fill(150, { isApproved: false });
  await fill(90);
  const enforce = (asker: "outsider" | "team") =>
    t.run((ctx) => enforceFeedbackLimit(ctx, organizationId, asker));

  await enforce("team");
  await fill(9);
  await enforce("outsider");
  await fill(1);
  await expect(enforce("team")).rejects.toThrow(
    "This workspace holds the 100 requests of the Free plan. Move some to the trash, or upgrade to Pro, which holds 5,000."
  );
  await expect(enforce("outsider")).rejects.toThrow(
    "This team isn’t taking new requests right now. Try again another day."
  );
});
