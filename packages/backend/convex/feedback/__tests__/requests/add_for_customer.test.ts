/// <reference types="vite/client" />
import { expect, test } from "vitest";
import { api } from "../../../_generated/api";
import type { Id } from "../../../_generated/dataModel";
import { seedFeedback } from "../../../test.fixtures";
import {
  requestDoc,
  seedExternalUser,
  setupWorkspace,
} from "../workspace.fixtures";

const setup = async () => {
  const workspace = await setupWorkspace();
  const { organizationId, t } = workspace;
  const feedbackId = await t.run((ctx) => seedFeedback(ctx, organizationId));
  const followers = () =>
    t.run((ctx) =>
      ctx.db
        .query("feedbackSubscriptions")
        .withIndex("by_feedback", (q) => q.eq("feedbackId", feedbackId))
        .collect()
    );
  return { ...workspace, feedbackId, followers };
};

test("a teammate adds one more customer to a request once", async () => {
  const { feedbackId, followers, member, organizationId, t } = await setup();
  const before = await requestDoc(t, feedbackId);
  const externalUserId = await seedExternalUser(t, organizationId);
  const add = () =>
    member.mutation(api.feedback.votes.addForCustomer, {
      feedbackId,
      onBehalfOf: { externalUserId },
    });

  expect(await add()).toEqual({ added: true });
  expect(await add()).toEqual({ added: false });

  expect((await requestDoc(t, feedbackId)).voteCount).toBe(
    before.voteCount + 1
  );
  expect(await followers()).toMatchObject([{ externalUserId }]);
});

test("an email nobody knows becomes a customer", async () => {
  const { feedbackId, followers, member, t } = await setup();
  await member.mutation(api.feedback.votes.addForCustomer, {
    feedbackId,
    onBehalfOf: { email: "Ann@Customer.test", name: "Ann" },
  });
  const [follower] = await followers();
  const customer = await t.run(async (ctx) =>
    follower?.externalUserId ? await ctx.db.get(follower.externalUserId) : null
  );
  expect(customer).toMatchObject({
    email: "ann@customer.test",
    name: "Ann",
    verified: false,
  });
});

test("nobody outside the team can vote for a customer", async () => {
  const { customer, feedbackId, outsider } = await setup();
  const args: {
    feedbackId: Id<"feedback">;
    onBehalfOf: { email: string };
  } = { feedbackId, onBehalfOf: { email: "ann@customer.test" } };
  for (const stranger of [customer, outsider]) {
    await expect(
      stranger.mutation(api.feedback.votes.addForCustomer, args)
    ).rejects.toThrow("access");
  }
});
