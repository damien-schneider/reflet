/// <reference types="vite/client" />
import { describe, expect, test } from "vitest";
import { api } from "../../_generated/api";
import { seedFeedback } from "../../test.fixtures";
import { setupWorkspace } from "./workspace.fixtures";

const setup = async () => {
  const { customer, organizationId, t } = await setupWorkspace();
  const feedbackId = await t.run((ctx) =>
    seedFeedback(ctx, organizationId, { title: "Dark mode" })
  );
  const { isSubscribed, toggle } = api.feedback.subscriptions;
  return {
    follow: (shouldFollow?: boolean) =>
      customer.mutation(toggle, { feedbackId, shouldFollow }),
    isFollowing: () => customer.query(isSubscribed, { feedbackId }),
  };
};

describe("following a request", () => {
  test("never stops because a page showed an old state", async () => {
    const { follow, isFollowing } = await setup();
    expect(await follow(true)).toEqual({ subscribed: true });
    expect(await follow(true)).toEqual({ subscribed: true });
    expect(await isFollowing()).toBe(true);
    expect(await follow(false)).toEqual({ subscribed: false });
    expect(await follow(false)).toEqual({ subscribed: false });
    expect(await isFollowing()).toBe(false);
  });

  test("turns around for a page that doesn’t say what it means", async () => {
    const { follow, isFollowing } = await setup();
    expect(await follow()).toEqual({ subscribed: true });
    expect(await follow()).toEqual({ subscribed: false });
    expect(await isFollowing()).toBe(false);
  });
});
