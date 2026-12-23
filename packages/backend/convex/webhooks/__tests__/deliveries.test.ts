/// <reference types="vite/client" />
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { api } from "../../_generated/api";
import type { Doc, Id } from "../../_generated/dataModel";
import { seedFeedback, seedOrganization } from "../../test.fixtures";
import { setupTest } from "../../test.helpers";

const ADMIN = { _id: "user_admin", email: "admin@example.com" };
const MEMBER = { _id: "user_member", email: "member@example.com" };
const OTHER_ADMIN = { _id: "user_other", email: "other@example.com" };

type Delivery = Partial<Doc<"webhookDeliveries">>;

async function setup() {
  const t = setupTest({ authUsers: [ADMIN, MEMBER, OTHER_ADMIN] });
  const ids = await t.run(async (ctx) => {
    const organizationId = await seedOrganization(ctx);
    const otherId = await seedOrganization(ctx, { slug: "other" });
    const memberships = [
      [organizationId, ADMIN._id, "admin"],
      [organizationId, MEMBER._id, "member"],
      [otherId, OTHER_ADMIN._id, "admin"],
    ] as const;
    for (const [orgId, userId, role] of memberships) {
      await ctx.db.insert("organizationMembers", {
        createdAt: Date.now(),
        organizationId: orgId,
        role,
        userId,
      });
    }
    const addWebhook = (url: string) =>
      ctx.db.insert("organizationWebhooks", {
        consecutiveFailures: 0,
        createdAt: Date.now(),
        events: ["feedback.created"],
        isActive: true,
        organizationId,
        secret: "shh",
        updatedAt: Date.now(),
        url,
      });
    return {
      feedbackId: await seedFeedback(ctx, organizationId),
      noisy: await addWebhook("https://noisy.example.com"),
      organizationId,
      quiet: await addWebhook("https://quiet.example.com"),
    };
  });
  const as = (user: { _id: string }) =>
    t.withIdentity({ sessionId: user._id, subject: user._id });
  const addDelivery = (
    webhookId: Id<"organizationWebhooks">,
    fields: Delivery = {}
  ) =>
    t.run((ctx) =>
      ctx.db.insert("webhookDeliveries", {
        attempts: 3,
        createdAt: Date.now(),
        event: "feedback.created",
        feedbackId: ids.feedbackId,
        lastError: "HTTP 500",
        organizationId: ids.organizationId,
        responseStatus: 500,
        status: "failed",
        webhookId,
        ...fields,
      })
    );
  return { addDelivery, as, t, ...ids };
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => {
      throw new Error("offline");
    })
  );
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("deliveries of one endpoint", () => {
  test("a noisy endpoint doesn’t hide the others", async () => {
    const { addDelivery, as, noisy, organizationId, quiet } = await setup();
    const quietDelivery = await addDelivery(quiet);
    for (let i = 0; i < 55; i++) {
      await addDelivery(noisy);
    }
    const admin = as(ADMIN);
    const page = await admin.query(api.webhooks.deliveries.list, {
      paginationOpts: { cursor: null, numItems: 20 },
      webhookId: quiet,
    });
    expect(page.page.map((delivery) => delivery._id)).toEqual([quietDelivery]);
    expect(page.isDone).toBe(true);

    const webhooks = await admin.query(api.webhooks.queries.list, {
      organizationId,
    });
    expect(
      webhooks.find((webhook) => webhook._id === quiet)?.lastDelivery?._id
    ).toBe(quietDelivery);
    expect(JSON.stringify(webhooks)).not.toContain("shh");
  });

  test("come newest first, a page at a time", async () => {
    const { addDelivery, as, quiet } = await setup();
    const ids = [await addDelivery(quiet), await addDelivery(quiet)];
    const read = (cursor: string | null) =>
      as(ADMIN).query(api.webhooks.deliveries.list, {
        paginationOpts: { cursor, numItems: 1 },
        webhookId: quiet,
      });
    const first = await read(null);
    const second = await read(first.continueCursor);
    expect([...first.page, ...second.page].map(({ _id }) => _id)).toEqual(
      ids.reverse()
    );
  });

  test("are for admins of that organization", async () => {
    const { as, quiet, t } = await setup();
    for (const client of [as(MEMBER), as(OTHER_ADMIN), t]) {
      await expect(
        client.query(api.webhooks.deliveries.list, {
          paginationOpts: { cursor: null, numItems: 5 },
          webhookId: quiet,
        })
      ).rejects.toThrow();
    }
  });
});

describe("sending a delivery again", () => {
  test("queues a new one and keeps the old in the history", async () => {
    const { addDelivery, as, feedbackId, quiet, t } = await setup();
    const deliveryId = await addDelivery(quiet);
    const copyId = await as(ADMIN).mutation(api.webhooks.deliveries.redeliver, {
      deliveryId,
    });
    const [original, copy] = await t.run(async (ctx) => [
      await ctx.db.get(deliveryId),
      await ctx.db.get(copyId),
    ]);
    expect(original).toMatchObject({ attempts: 3, status: "failed" });
    expect(copy).toMatchObject({
      attempts: 0,
      event: "feedback.created",
      feedbackId,
      status: "pending",
      webhookId: quiet,
    });
    expect(copy?.lastError).toBeUndefined();
    await t.finishAllScheduledFunctions(vi.runAllTimers);
    const sent = await t.run((ctx) => ctx.db.get(copyId));
    expect(sent?.attempts).toBeGreaterThan(0);
  });

  test("waits for the first attempt to finish and for the webhook to be on", async () => {
    const { addDelivery, as, quiet, t } = await setup();
    const admin = as(ADMIN);
    const pending = await addDelivery(quiet, { status: "pending" });
    await expect(
      admin.mutation(api.webhooks.deliveries.redeliver, {
        deliveryId: pending,
      })
    ).rejects.toThrow("still being sent");

    const failed = await addDelivery(quiet);
    await t.run((ctx) => ctx.db.patch(quiet, { isActive: false }));
    await expect(
      admin.mutation(api.webhooks.deliveries.redeliver, { deliveryId: failed })
    ).rejects.toThrow("Turn the webhook on");
  });

  test("is for admins of that organization", async () => {
    const { addDelivery, as, quiet, t } = await setup();
    const deliveryId = await addDelivery(quiet);
    for (const client of [as(MEMBER), as(OTHER_ADMIN), t]) {
      await expect(
        client.mutation(api.webhooks.deliveries.redeliver, { deliveryId })
      ).rejects.toThrow();
    }
  });
});

test("deleting a webhook clears its whole history and nobody else’s", async () => {
  const { addDelivery, as, noisy, quiet, t } = await setup();
  const kept = await addDelivery(quiet);
  for (let i = 0; i < 205; i++) {
    await addDelivery(noisy);
  }
  await as(ADMIN).mutation(api.webhooks.mutations.remove, { webhookId: noisy });
  await t.finishAllScheduledFunctions(vi.runAllTimers);
  const left = await t.run((ctx) =>
    ctx.db.query("webhookDeliveries").collect()
  );
  expect(left.map(({ _id }) => _id)).toEqual([kept]);
});
