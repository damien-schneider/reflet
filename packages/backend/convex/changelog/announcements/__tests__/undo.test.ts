/// <reference types="vite/client" />
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "../../../_generated/api";
import type { Id } from "../../../_generated/dataModel";
import { seedOrganization } from "../../../test.fixtures";
import type { Announcement } from "../../tableFields";
import {
  ADMIN,
  EVERYBODY,
  MEMBER,
  OUTSIDER,
  setupRelease,
  startFakeEmailProvider,
  stopFakeEmailProvider,
  VOTER,
} from "./release.fixtures";

const HOUR_MS = 60 * 60 * 1000;

beforeEach(startFakeEmailProvider);
afterEach(stopFakeEmailProvider);

type Release = Awaited<ReturnType<typeof setupRelease>>;

const shippedStage = ({ as, organizationId }: Release) =>
  as(ADMIN).mutation(api.organizations.status_mutations.create, {
    color: "green",
    name: "Shipped",
    organizationId,
    semanticStatus: "completed",
  });

const requestOf = ({ feedbackId, t }: Release) =>
  t.run((ctx) => ctx.db.get(feedbackId));

const historyOf = ({ feedbackId, t }: Release) =>
  t.run((ctx) =>
    ctx.db
      .query("activityLogs")
      .filter((q) => q.eq(q.field("feedbackId"), feedbackId))
      .collect()
  );

const undo = ({ as, releaseId }: Release, user = ADMIN) =>
  as(user).mutation(api.changelog.actions.undoPublish, { id: releaseId });

describe("publishing", () => {
  test("moves the linked requests to the chosen stage, and only then", async () => {
    const org = await setupRelease();
    const moveRequestsTo = await shippedStage(org);
    await org.as(ADMIN).mutation(api.changelog.feedback_links.linkFeedback, {
      feedbackId: org.feedbackId,
      newStatus: "completed",
      releaseId: org.releaseId,
    });
    expect((await requestOf(org))?.status).toBe("open");

    await org.publish({ ...EVERYBODY, moveRequestsTo });
    expect(await requestOf(org)).toMatchObject({
      organizationStatusId: moveRequestsTo,
      status: "completed",
    });
    expect(await historyOf(org)).toEqual([]);

    await org.letEmailsLeave();
    expect(await historyOf(org)).toMatchObject([
      { action: "status_changed", authorId: ADMIN._id },
    ]);
  });

  test("refuses a stage of another workspace, now or scheduled", async () => {
    const org = await setupRelease();
    const foreignStage: Id<"organizationStatuses"> = await org.t.run(
      async (ctx) =>
        ctx.db.insert("organizationStatuses", {
          color: "green",
          createdAt: Date.now(),
          name: "Shipped",
          order: 0,
          organizationId: await seedOrganization(ctx, { slug: "other" }),
          semanticStatus: "completed",
          updatedAt: Date.now(),
        })
    );
    const announcement: Announcement = {
      ...EVERYBODY,
      moveRequestsTo: foreignStage,
    };

    await expect(org.publish(announcement)).rejects.toThrow(
      "stage of this workspace"
    );
    await expect(
      org.as(ADMIN).mutation(api.changelog.scheduling.schedulePublish, {
        announcement,
        id: org.releaseId,
        scheduledPublishAt: Date.now() + HOUR_MS,
      })
    ).rejects.toThrow("stage of this workspace");
  });

  test("on schedule carries out what was chosen when scheduling", async () => {
    const org = await setupRelease();
    const moveRequestsTo = await shippedStage(org);
    await org.vote({ userId: VOTER._id });
    await org.subscriber({ email: "reader@acme.test" });
    await org.as(ADMIN).mutation(api.changelog.scheduling.schedulePublish, {
      announcement: { ...EVERYBODY, emailSubscribers: false, moveRequestsTo },
      id: org.releaseId,
      scheduledPublishAt: Date.now() + HOUR_MS,
    });
    expect((await requestOf(org))?.status).toBe("open");

    vi.advanceTimersByTime(HOUR_MS);
    await org.letEmailsLeave();

    expect((await requestOf(org))?.status).toBe("completed");
    expect(await org.sentEmails()).toEqual([
      { emailType: "feedback_shipped", to: VOTER.email },
    ]);
  });

  test("tells the author of a moved request which release did it", async () => {
    const org = await setupRelease();
    await org.t.run((ctx) =>
      ctx.db.patch(org.feedbackId, { authorId: VOTER._id })
    );
    const moveRequestsTo = await shippedStage(org);
    await org.publish({ ...EVERYBODY, moveRequestsTo });
    await org.letEmailsLeave();

    expect(
      await org.as(VOTER).query(api.notifications.queries.list, {})
    ).toMatchObject([
      {
        feedbackId: org.feedbackId,
        organizationId: org.organizationId,
        releaseId: org.releaseId,
        type: "status_change",
      },
    ]);
  });

  test("on schedule leaves the requests alone when the stage is gone by then", async () => {
    const org = await setupRelease();
    const moveRequestsTo = await shippedStage(org);
    await org.as(ADMIN).mutation(api.changelog.scheduling.schedulePublish, {
      announcement: { ...EVERYBODY, moveRequestsTo },
      id: org.releaseId,
      scheduledPublishAt: Date.now() + HOUR_MS,
    });
    await org.t.run((ctx) => ctx.db.delete(moveRequestsTo));
    vi.setSystemTime(Date.now() + 2 * HOUR_MS);

    await org.t.mutation(
      internal.changelog.scheduling.checkMissedScheduledReleases,
      {}
    );

    expect((await org.release())?.publishedAt).toBeDefined();
    expect((await requestOf(org))?.status).toBe("open");
  });
});

describe("undoing a publish", () => {
  test("within a minute leaves no trace and sends nothing", async () => {
    const org = await setupRelease();
    const moveRequestsTo = await shippedStage(org);
    await org.vote({ userId: VOTER._id });
    await org.publish({ ...EVERYBODY, moveRequestsTo, pushToGithub: true });
    expect((await org.release())?.announcesAt).toBeGreaterThan(Date.now());

    await undo(org);
    await org.letEmailsLeave();

    const release = await org.release();
    expect(release?.publishedAt).toBeUndefined();
    expect(release?.announcesAt).toBeUndefined();
    expect(release?.notifiedAt).toBeUndefined();
    const request = await requestOf(org);
    expect(request?.status).toBe("open");
    expect(request?.organizationStatusId).toBeUndefined();
    expect(request?.completedAt).toBeUndefined();
    expect(await historyOf(org)).toEqual([]);
    expect(await org.sentEmails()).toEqual([]);
  });

  test("still tells everybody when the release is published again", async () => {
    const org = await setupRelease();
    await org.vote({ userId: VOTER._id });
    await org.publish();
    await undo(org);

    await org.publish();
    await org.letEmailsLeave();

    expect(await org.sentEmails()).toHaveLength(1);
  });

  test("is refused once the emails left, and the release stays online", async () => {
    const org = await setupRelease();
    await org.vote({ userId: VOTER._id });
    await org.publish();
    await org.letEmailsLeave();

    await expect(undo(org)).rejects.toThrow("already left");
    expect((await org.release())?.publishedAt).toBeDefined();
  });

  test("deleting a release that was just published sends nothing", async () => {
    const org = await setupRelease();
    await org.vote({ userId: VOTER._id });
    await org.publish();

    await org.as(ADMIN).mutation(api.changelog.actions.remove, {
      id: org.releaseId,
    });
    await org.letEmailsLeave();

    expect(await org.sentEmails()).toEqual([]);
  });

  test.each([
    ["a member", MEMBER, "admin"],
    ["an outsider", OUTSIDER, "have access"],
  ])("is not for %s", async (_who, user, reason) => {
    const org = await setupRelease();
    await org.publish();

    await expect(undo(org, user)).rejects.toThrow(reason);
  });
});
