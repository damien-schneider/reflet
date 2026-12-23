/// <reference types="vite/client" />
import { beforeEach, describe, expect, test, vi } from "vitest";
import { api } from "../../../_generated/api";
import { seedOrganization } from "../../../test.fixtures";
import type { TestContext } from "../../../test.helpers";
import { setupTest } from "../../../test.helpers";

const PUBLIC_KEY = "fb_pub_visitors";
const FROM_ONE_VISITOR = 10;
const FREE_WORKSPACE_PER_DAY = 30;
const TOO_MANY_FROM_ONE =
  "You’ve sent a lot of requests in a short time. Try again in a few hours.";
const TOO_MANY_TODAY =
  "This team received a lot of requests today. Try again tomorrow.";

const CUSTOMER = { _id: "user_customer", email: "sofia@customer.test" };

beforeEach(() => {
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
});

const setup = async (stripeSubscriptionStatus?: string) => {
  const t = setupTest({ authUsers: [CUSTOMER], stripeSubscriptionStatus });
  const organizationId = await t.run(async (ctx) => {
    const id = await seedOrganization(ctx);
    await ctx.db.insert("organizationApiKeys", {
      createdAt: Date.now(),
      isActive: true,
      name: "Widget",
      organizationId: id,
      publicKey: PUBLIC_KEY,
      secretKeyHash: "c".repeat(64),
    });
    return id;
  });
  const post = (from: Pick<TestContext, "mutation">) =>
    from.mutation(api.feedback.actions.createPublicOrg, {
      organizationId,
      title: "Dark mode",
    });
  const postMany = async (ip: string, count: number) => {
    for (let index = 0; index < count; index++) {
      await post(t.withRequestMetadata({ ip }));
    }
  };
  const report = (ip: string) =>
    t.withRequestMetadata({ ip }).fetch("/api/v1/feedback/create", {
      body: JSON.stringify({ description: "Broken", title: "Checkout" }),
      headers: { Authorization: `Bearer ${PUBLIC_KEY}` },
      method: "POST",
    });
  return { organizationId, post, postMany, report, t };
};

describe("requests from outside", () => {
  test("one visitor runs out without blocking the others", async () => {
    const { post, postMany, t } = await setup();
    await postMany("9.9.9.9", FROM_ONE_VISITOR);

    await expect(
      post(t.withRequestMetadata({ ip: "9.9.9.9" }))
    ).rejects.toThrow(TOO_MANY_FROM_ONE);
    await expect(
      post(t.withRequestMetadata({ ip: "8.8.8.8" }))
    ).resolves.toBeDefined();
  });

  test("addresses of one IPv6 network are one visitor", async () => {
    const { post, postMany, t } = await setup();
    await postMany("2a01:cb00:1:2::1", FROM_ONE_VISITOR);

    await expect(
      post(t.withRequestMetadata({ ip: "2a01:cb00:1:2:aaaa::9" }))
    ).rejects.toThrow(TOO_MANY_FROM_ONE);
    await expect(
      post(t.withRequestMetadata({ ip: "2a01:cb00:1:3::1" }))
    ).resolves.toBeDefined();
  });

  test("somebody signed in counts as a person, not as a network", async () => {
    const { organizationId, postMany, t } = await setup();
    const ip = "9.9.9.9";
    await postMany(ip, FROM_ONE_VISITOR);
    const customer = t
      .withIdentity({ sessionId: CUSTOMER._id, subject: CUSTOMER._id })
      .withRequestMetadata({ ip });
    const ask = () =>
      customer.mutation(api.feedback.mutations.create, {
        description: "",
        organizationId,
        title: "Dark mode",
      });

    for (let index = 0; index < FROM_ONE_VISITOR; index++) {
      await ask();
    }
    await expect(ask()).rejects.toThrow(TOO_MANY_FROM_ONE);
  });

  test("a crowd fills a Free workspace slowly, and hears why", async () => {
    const { post, postMany, t } = await setup();
    for (let person = 0; person < FREE_WORKSPACE_PER_DAY / 10; person++) {
      await postMany(`9.9.9.${person}`, 10);
    }
    await expect(
      post(t.withRequestMetadata({ ip: "8.8.8.8" }))
    ).rejects.toThrow(TOO_MANY_TODAY);
  });

  test("a Pro workspace takes many more", async () => {
    const { post, postMany, t } = await setup("active");
    for (let person = 0; person <= FREE_WORKSPACE_PER_DAY / 10; person++) {
      await postMany(`9.9.9.${person}`, 10);
    }
    await expect(
      post(t.withRequestMetadata({ ip: "8.8.8.8" }))
    ).resolves.toBeDefined();
  });

  test("the API answers 429 with the same words", async () => {
    const { report } = await setup();
    for (let index = 0; index < FROM_ONE_VISITOR; index++) {
      expect((await report("9.9.9.9")).status).toBe(201);
    }

    const refused = await report("9.9.9.9");

    expect(refused.status).toBe(429);
    expect(await refused.json()).toEqual({ error: TOO_MANY_FROM_ONE });
    expect((await report("8.8.8.8")).status).toBe(201);
  });
});
