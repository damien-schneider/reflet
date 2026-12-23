/// <reference types="vite/client" />
import { expect, test, vi } from "vitest";
import { api } from "../../_generated/api";
import { changeFeedbackStatus } from "../../feedback/status_change";
import { seedFeedback, seedOrganization } from "../../test.fixtures";
import { setupTest } from "../../test.helpers";

const AUTHOR = { _id: "user_author", email: "author@acme.test" };
const ADMIN = { _id: "user_admin", email: "admin@acme.test" };
const DAY_MS = 24 * 60 * 60 * 1000;

const setup = async () => {
  const t = setupTest({ authUsers: [AUTHOR, ADMIN] });
  const { feedbackId, organizationId } = await t.run(async (ctx) => {
    const orgId = await seedOrganization(ctx);
    await ctx.db.insert("organizationMembers", {
      createdAt: Date.now(),
      organizationId: orgId,
      role: "owner",
      userId: ADMIN._id,
    });
    return {
      feedbackId: await seedFeedback(ctx, orgId, { authorId: AUTHOR._id }),
      organizationId: orgId,
    };
  });
  const as = (user: { _id: string }) =>
    t.withIdentity({ sessionId: user._id, subject: user._id });

  const moveFeedback = async (actorId: string) =>
    await t.run(async (ctx) => {
      const feedback = await ctx.db.get(feedbackId);
      if (!feedback) {
        throw new Error("Feedback missing");
      }
      await changeFeedbackStatus(ctx, feedback, {
        actorId,
        source: "user",
        status: "planned",
      });
    });

  const insertNotification = async (userId: string) =>
    await t.run(async (ctx) =>
      ctx.db.insert("notifications", {
        createdAt: Date.now(),
        feedbackId,
        isRead: false,
        message: "Draft lost on save",
        title: "New comment",
        type: "new_comment",
        userId,
      })
    );

  const pushTypes = async () =>
    await t.run(async (ctx) =>
      (await ctx.db.system.query("_scheduled_functions").collect())
        .filter((job) => job.name === "notifications/push:sendPushNotification")
        .map((job) => job.args[0].type)
    );

  return {
    as,
    feedbackId,
    insertNotification,
    moveFeedback,
    organizationId,
    pushTypes,
    t,
  };
};

test("the author hears when a teammate moves their feedback, and reading it clears the badge", async () => {
  const { as, feedbackId, moveFeedback, pushTypes } = await setup();

  await moveFeedback(ADMIN._id);

  const author = as(AUTHOR);
  const [notification] = await author.query(api.notifications.queries.list, {});
  expect(notification).toMatchObject({
    href: `/acme/feedback/${feedbackId}`,
    isRead: false,
    kind: "notification",
    title: "Your request moved to Planned",
    type: "status_change",
  });
  expect(await pushTypes()).toEqual(["status_change"]);
  expect(await author.query(api.notifications.queries.getUnreadCount, {})).toBe(
    1
  );

  if (notification?.kind !== "notification") {
    throw new Error("Expected a stored notification");
  }
  await author.mutation(api.notifications.queries.markAsRead, {
    notificationId: notification._id,
  });
  expect(await author.query(api.notifications.queries.getUnreadCount, {})).toBe(
    0
  );
});

test("authors who move their own feedback are not notified about it", async () => {
  const { as, moveFeedback, pushTypes } = await setup();

  await moveFeedback(AUTHOR._id);

  expect(await as(AUTHOR).query(api.notifications.queries.list, {})).toEqual(
    []
  );
  expect(await pushTypes()).toEqual([]);
});

test("nobody can mark someone else’s notification as read", async () => {
  const { as, insertNotification, t } = await setup();
  const notificationId = await insertNotification(AUTHOR._id);

  await expect(
    as(ADMIN).mutation(api.notifications.queries.markAsRead, {
      notificationId,
    })
  ).rejects.toThrow("This notification no longer exists");
  expect((await t.run(async (ctx) => ctx.db.get(notificationId)))?.isRead).toBe(
    false
  );
});

test("mark all as read clears notifications but keeps live invitations waiting", async () => {
  const { as, insertNotification, organizationId, t } = await setup();
  await insertNotification(AUTHOR._id);
  await insertNotification(AUTHOR._id);
  const otherUsersNotification = await insertNotification(ADMIN._id);
  const invite = async (token: string, expiresAt: number) =>
    await t.run(async (ctx) =>
      ctx.db.insert("invitations", {
        createdAt: Date.now(),
        email: AUTHOR.email,
        expiresAt,
        inviterId: ADMIN._id,
        organizationId,
        role: "member",
        status: "pending",
        token,
      })
    );
  await invite("live-token", Date.now() + DAY_MS);
  await invite("expired-token", Date.now() - DAY_MS);

  const author = as(AUTHOR);
  await author.mutation(api.notifications.queries.markAllAsRead, {});

  expect(await author.query(api.notifications.queries.getUnreadCount, {})).toBe(
    1
  );
  const unread = (
    await author.query(api.notifications.queries.list, {})
  ).filter((item) => !item.isRead);
  expect(unread).toEqual([
    expect.objectContaining({ href: "/invite/live-token", kind: "invitation" }),
  ]);
  expect(
    (await t.run(async (ctx) => ctx.db.get(otherUsersNotification)))?.isRead
  ).toBe(false);
});

test("marking everything as read continues past one batch", async () => {
  vi.useFakeTimers();
  const { as, t } = await setup();
  await t.run(async (ctx) => {
    for (let index = 0; index < 501; index++) {
      await ctx.db.insert("notifications", {
        createdAt: Date.now(),
        isRead: false,
        message: "Draft lost on save",
        title: "New comment",
        type: "new_comment",
        userId: AUTHOR._id,
      });
    }
  });
  const author = as(AUTHOR);
  expect(await author.query(api.notifications.queries.getUnreadCount, {})).toBe(
    100
  );

  await author.mutation(api.notifications.queries.markAllAsRead, {});
  await t.finishAllScheduledFunctions(vi.runAllTimers);
  vi.useRealTimers();

  expect(await author.query(api.notifications.queries.getUnreadCount, {})).toBe(
    0
  );
});

test("support and incident notifications lead to the conversation and the status page", async () => {
  const { as, organizationId, t } = await setup();
  const { conversationId, incidentId } = await t.run(async (ctx) => {
    const now = Date.now();
    const conversation = await ctx.db.insert("supportConversations", {
      adminUnreadCount: 1,
      createdAt: now,
      lastMessageAt: now,
      organizationId,
      status: "open",
      updatedAt: now,
      userId: AUTHOR._id,
      userUnreadCount: 1,
    });
    const incident = await ctx.db.insert("statusIncidents", {
      affectedMonitorIds: [],
      autoDetected: true,
      createdAt: now,
      organizationId,
      severity: "major",
      startedAt: now,
      status: "investigating",
      title: "API is slow",
      updatedAt: now,
    });
    await ctx.db.insert("supportThreadTokens", {
      conversationId: conversation,
      token: "thread-token",
    });
    const shared = {
      createdAt: now,
      isRead: false,
      message: "",
      organizationId,
      title: "",
    };
    await ctx.db.insert("notifications", {
      ...shared,
      conversationId: conversation,
      type: "support_inbox_message",
      userId: ADMIN._id,
    });
    await ctx.db.insert("notifications", {
      ...shared,
      incidentId: incident,
      type: "incident_detected",
      userId: ADMIN._id,
    });
    await ctx.db.insert("notifications", {
      ...shared,
      conversationId: conversation,
      type: "new_support_message",
      userId: AUTHOR._id,
    });
    return { conversationId: conversation, incidentId: incident };
  });

  const links = async (user: { _id: string }) =>
    (await as(user).query(api.notifications.queries.list, {})).map(
      ({ href, type }) => ({ href, type })
    );
  expect(await links(ADMIN)).toEqual(
    expect.arrayContaining([
      {
        href: `/dashboard/acme/inbox?conversation=${conversationId}`,
        type: "support_inbox_message",
      },
      { href: "/dashboard/acme/status", type: "incident_detected" },
    ])
  );
  expect(await links(AUTHOR)).toEqual([
    { href: "/support/t/thread-token", type: "new_support_message" },
  ]);
  expect(await as(ADMIN).query(api.notifications.queries.list, {})).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ conversationId, organizationId }),
      expect.objectContaining({ incidentId, organizationId }),
    ])
  );
});

test("every row says which workspace it belongs to", async () => {
  const { as, feedbackId, insertNotification, organizationId, t } =
    await setup();
  await insertNotification(ADMIN._id);
  await t.run(async (ctx) => {
    const otherId = await seedOrganization(ctx, {
      name: "Globex",
      slug: "globex",
    });
    await ctx.db.insert("notifications", {
      createdAt: Date.now() + 1,
      isRead: false,
      message: "API is down",
      organizationId: otherId,
      title: "Incident detected",
      type: "incident_detected",
      userId: ADMIN._id,
    });
    await ctx.db.insert("invitations", {
      createdAt: Date.now() + 2,
      email: ADMIN.email,
      expiresAt: Date.now() + DAY_MS,
      inviterId: AUTHOR._id,
      organizationId: otherId,
      role: "member",
      status: "pending",
      token: "token",
    });
    await ctx.db.patch(organizationId, { name: "Acme" });
  });

  const rows = await as(ADMIN).query(api.notifications.queries.list, {});

  expect(rows.map((row) => [row.type, row.organizationName])).toEqual([
    ["invitation", "Globex"],
    ["incident_detected", "Globex"],
    ["new_comment", "Acme"],
  ]);

  await t.run((ctx) => ctx.db.delete(feedbackId));
  const [, , orphan] = await as(ADMIN).query(
    api.notifications.queries.list,
    {}
  );
  expect(orphan?.organizationName).toBeUndefined();
});
