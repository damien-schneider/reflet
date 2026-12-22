/// <reference types="vite/client" />
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "../../_generated/api";
import { scheduledFunctionNames, seedOrganization } from "../../test.fixtures";
import type { AuthTestUser } from "../../test.helpers";
import { setupTest } from "../../test.helpers";
import {
  AUDIENCE_START,
  createAudienceReader,
} from "../announcements/audience";

const CONFIRMATION_EMAIL = "email/renderer:sendSubscriptionConfirmationEmail";
const VICTIM = "victim@example.com";

const setup = async (authUsers: AuthTestUser[] = []) => {
  const t = setupTest({ authUsers });
  const organizationId = await t.run((ctx) => seedOrganization(ctx));
  const recipients = async () => {
    const page = await t.run((ctx) =>
      createAudienceReader(ctx, {
        emailSubscribers: true,
        organizationId,
        requestIds: [],
      })(AUDIENCE_START)
    );
    return page.members;
  };
  const notifiedEmails = async () => [
    ...new Set((await recipients()).map(({ email }) => email)),
  ];
  const subscriberRow = (email: string) =>
    t.run((ctx) =>
      ctx.db
        .query("changelogSubscribers")
        .withIndex("by_email_org", (q) =>
          q.eq("email", email).eq("organizationId", organizationId)
        )
        .unique()
    );
  const confirmationEmailCount = async () => {
    const names = await t.run((ctx) => scheduledFunctionNames(ctx));
    return names.filter((name) => name === CONFIRMATION_EMAIL).length;
  };
  return {
    confirmationEmailCount,
    notifiedEmails,
    organizationId,
    recipients,
    subscriberRow,
    t,
  };
};

const subscribeMany = async (
  subscribe: (email: string) => Promise<null>,
  emails: string[]
) => {
  for (const email of emails) {
    await subscribe(email);
  }
};

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("changelog email subscriptions", () => {
  test("an anonymous subscription is not notified until its confirmation link is used", async () => {
    const {
      confirmationEmailCount,
      notifiedEmails,
      organizationId,
      subscriberRow,
      t,
    } = await setup();

    await t.mutation(api.changelog.subscriptions.subscribeByEmail, {
      email: ` ${VICTIM.toUpperCase()} `,
      organizationId,
    });

    expect(await notifiedEmails()).toEqual([]);
    expect(await confirmationEmailCount()).toBe(1);

    const token = (await subscriberRow(VICTIM))?.confirmationToken ?? "";
    const open = () =>
      t.mutation(api.changelog.subscriptions.confirmByToken, { token });
    const page = {
      changelogUrl: "/acme/changelog",
      list: "changelog",
      organizationName: "Acme",
      organizationSlug: "acme",
    };
    expect(await open()).toEqual({ ...page, alreadyDone: false });

    expect(await notifiedEmails()).toEqual([VICTIM]);
    expect(await open()).toEqual({ ...page, alreadyDone: true });
    await expect(
      t.mutation(api.changelog.subscriptions.confirmByToken, {
        token: "unknown",
      })
    ).rejects.toThrow("Invalid or expired confirmation link");
  });

  test("subscribers stored before double opt-in keep receiving releases", async () => {
    const { notifiedEmails, organizationId, t } = await setup();
    await t.run((ctx) =>
      ctx.db.insert("changelogSubscribers", {
        email: "legacy@example.com",
        organizationId,
        subscribedAt: Date.now(),
        unsubscribeToken: "legacy-token",
      })
    );

    expect(await notifiedEmails()).toEqual(["legacy@example.com"]);
  });

  test("re-subscribing a pending address stops sending confirmations at the per-address limit", async () => {
    const { confirmationEmailCount, organizationId, t } = await setup();
    const subscribe = (email: string) =>
      t.mutation(api.changelog.subscriptions.subscribeByEmail, {
        email,
        organizationId,
      });

    await subscribeMany(subscribe, [VICTIM, VICTIM, VICTIM]);

    await expect(subscribe(VICTIM)).rejects.toThrow("RateLimited");
    expect(await confirmationEmailCount()).toBe(3);
  });

  test("anonymous subscriptions to one organization are rate limited", async () => {
    const { organizationId, t } = await setup();
    const subscribe = (email: string) =>
      t.mutation(api.changelog.subscriptions.subscribeByEmail, {
        email,
        organizationId,
      });

    await subscribeMany(
      subscribe,
      Array.from({ length: 20 }, (_, index) => `user${index}@example.com`)
    );

    await expect(subscribe("one-too-many@example.com")).rejects.toThrow(
      "RateLimited"
    );
  });

  test("rejects addresses longer than 254 characters", async () => {
    const { organizationId, t } = await setup();

    await expect(
      t.mutation(api.changelog.subscriptions.subscribeByEmail, {
        email: `${"a".repeat(250)}@example.com`,
        organizationId,
      })
    ).rejects.toThrow("Invalid email format");
  });

  test("a signed-in user subscribing their own verified address skips confirmation", async () => {
    const owner = {
      _id: "user_owner",
      email: "Owner@Example.com",
      emailVerified: true,
    };
    const unverified = {
      _id: "user_unverified",
      email: "unverified@example.com",
      emailVerified: false,
    };
    const { confirmationEmailCount, notifiedEmails, organizationId, t } =
      await setup([owner, unverified]);
    const as = (userId: string) =>
      t.withIdentity({ sessionId: userId, subject: userId });

    await as(owner._id).mutation(api.changelog.subscriptions.subscribeByEmail, {
      email: owner.email,
      organizationId,
    });
    await as(owner._id).mutation(api.changelog.subscriptions.subscribeByEmail, {
      email: VICTIM,
      organizationId,
    });
    await as(unverified._id).mutation(
      api.changelog.subscriptions.subscribeByEmail,
      { email: unverified.email, organizationId }
    );

    expect(await notifiedEmails()).toEqual(["owner@example.com"]);
    expect(await confirmationEmailCount()).toBe(2);
  });

  test("the unsubscribe link of somebody subscribed both signed in and by email stops both, and undoing resumes both", async () => {
    const reader = {
      _id: "user_reader",
      email: "reader@example.com",
      emailVerified: true,
    };
    const { notifiedEmails, organizationId, recipients, t } = await setup([
      reader,
    ]);
    const asReader = t.withIdentity({
      sessionId: reader._id,
      subject: reader._id,
    });
    await asReader.mutation(api.changelog.subscriptions.subscribe, {
      organizationId,
    });
    await asReader.mutation(api.changelog.subscriptions.subscribeByEmail, {
      email: reader.email,
      organizationId,
    });
    const isSubscribed = () =>
      asReader.query(api.changelog.subscriptions.isSubscribed, {
        organizationId,
      });
    const token = (await recipients())[0]?.subscriberToken ?? "";

    await t.mutation(api.changelog.subscriptions.unsubscribeByToken, { token });
    expect(await notifiedEmails()).toEqual([]);
    expect(await isSubscribed()).toBe(false);

    await t.mutation(api.changelog.subscriptions.resubscribeByToken, { token });
    expect(await recipients()).toHaveLength(2);
    expect(await isSubscribed()).toBe(true);
  });

  test("whoever left by link can sign up again, but has to confirm again", async () => {
    const { notifiedEmails, organizationId, subscriberRow, t } = await setup();
    await t.run((ctx) =>
      ctx.db.insert("changelogSubscribers", {
        email: VICTIM,
        organizationId,
        subscribedAt: Date.now(),
        unsubscribedAt: Date.now(),
        unsubscribeToken: "left-token",
      })
    );

    await t.mutation(api.changelog.subscriptions.subscribeByEmail, {
      email: VICTIM,
      organizationId,
    });
    expect(await notifiedEmails()).toEqual([]);

    await t.mutation(api.changelog.subscriptions.confirmByToken, {
      token: (await subscriberRow(VICTIM))?.confirmationToken ?? "",
    });
    expect(await notifiedEmails()).toEqual([VICTIM]);
  });

  test("an address is forgotten 30 days after it unsubscribed", async () => {
    const { organizationId, subscriberRow, t } = await setup();
    const DAY_MS = 24 * 60 * 60 * 1000;
    await t.run(async (ctx) => {
      for (const [email, days] of [
        ["old@example.com", 31],
        ["recent@example.com", 29],
      ] as const) {
        await ctx.db.insert("changelogSubscribers", {
          email,
          organizationId,
          subscribedAt: 0,
          unsubscribedAt: Date.now() - days * DAY_MS,
          unsubscribeToken: email,
        });
      }
      await ctx.db.insert("changelogSubscribers", {
        email: "active@example.com",
        organizationId,
        subscribedAt: 0,
        unsubscribeToken: "active",
      });
    });

    await t.mutation(
      internal.changelog.subscribers.retention.purgeUnsubscribed,
      {}
    );

    expect(await subscriberRow("old@example.com")).toBeNull();
    expect(await subscriberRow("recent@example.com")).not.toBeNull();
    expect(await subscriberRow("active@example.com")).not.toBeNull();
  });

  test("unsubscribing while signed in also stops the address typed by hand", async () => {
    const reader = {
      _id: "user_reader",
      email: "reader@example.com",
      emailVerified: true,
    };
    const { notifiedEmails, organizationId, t } = await setup([reader]);
    const asReader = t.withIdentity({
      sessionId: reader._id,
      subject: reader._id,
    });
    await asReader.mutation(api.changelog.subscriptions.subscribeByEmail, {
      email: reader.email,
      organizationId,
    });
    await asReader.mutation(api.changelog.subscriptions.subscribe, {
      organizationId,
    });
    expect(await notifiedEmails()).toEqual([reader.email]);

    await asReader.mutation(api.changelog.subscriptions.unsubscribe, {
      organizationId,
    });

    expect(await notifiedEmails()).toEqual([]);
  });

  test("a mail client's one-click unsubscribe removes the subscription", async () => {
    const { notifiedEmails, organizationId, t } = await setup();
    await t.run((ctx) =>
      ctx.db.insert("changelogSubscribers", {
        email: VICTIM,
        organizationId,
        subscribedAt: Date.now(),
        unsubscribeToken: "one-click-token",
      })
    );

    const unknown = await t.fetch("/changelog-unsubscribe?token=nope", {
      method: "POST",
    });
    const response = await t.fetch(
      "/changelog-unsubscribe?token=one-click-token",
      { method: "POST" }
    );

    expect(unknown.status).toBe(404);
    expect(response.status).toBe(200);
    expect(await notifiedEmails()).toEqual([]);
  });
});
