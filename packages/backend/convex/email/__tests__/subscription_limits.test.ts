/// <reference types="vite/client" />
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { api } from "../../_generated/api";
import type { Id } from "../../_generated/dataModel";
import { rateLimiter } from "../../shared/rate_limits";
import { seedOrganization } from "../../test.fixtures";
import type { TestContext } from "../../test.helpers";
import { setupTest } from "../../test.helpers";

const FROM_ONE_VISITOR = 5;

const LISTS = [
  { list: "changelog", ref: api.changelog.subscriptions.subscribeByEmail },
  { list: "status", ref: api.status.subscriptions.subscribe },
];

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

const setup = async () => {
  const t = setupTest();
  const organizationId = await t.run((ctx) => seedOrganization(ctx));
  return { organizationId, t };
};

const useUpWorkspace = (t: TestContext, organizationId: Id<"organizations">) =>
  t.run((ctx) =>
    rateLimiter.limit(ctx, "emailSubscriptionPerOrg", {
      count: 300,
      key: organizationId,
    })
  );

describe.each(LISTS)("signing addresses up for the $list", ({ ref }) => {
  test("one visitor can’t block the others", async () => {
    const { organizationId, t } = await setup();
    const subscribe = (ip: string, email: string) =>
      t.withRequestMetadata({ ip }).mutation(ref, { email, organizationId });
    for (let index = 0; index < FROM_ONE_VISITOR; index++) {
      await subscribe("9.9.9.9", `user${index}@example.com`);
    }

    await expect(subscribe("9.9.9.9", "one-more@example.com")).rejects.toThrow(
      "You’ve signed up several addresses in a short time. Try again in an hour."
    );
    await expect(
      subscribe("8.8.8.8", "somebody@example.com")
    ).resolves.toBeNull();
  });

  test("a crowd hears that it is not about them", async () => {
    const { organizationId, t } = await setup();
    await useUpWorkspace(t, organizationId);

    await expect(
      t
        .withRequestMetadata({ ip: "8.8.8.8" })
        .mutation(ref, { email: "somebody@example.com", organizationId })
    ).rejects.toThrow(
      "Many people are signing up right now. Try again in an hour."
    );
  });
});
