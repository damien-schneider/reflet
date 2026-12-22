/// <reference types="vite/client" />
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "../../../_generated/api";
import type { Doc, Id } from "../../../_generated/dataModel";
import {
  ADMIN,
  EVERYBODY,
  setupRelease,
  startFakeEmailProvider,
  stopFakeEmailProvider,
} from "../../../changelog/announcements/__tests__/release.fixtures";
import { seedFeedback } from "../../../test.fixtures";

const REQUEST_COUNT = 120;

beforeEach(startFakeEmailProvider);
afterEach(stopFakeEmailProvider);

type Phase = Doc<"organizationStatuses">["semanticStatus"];

const setup = async () => {
  const org = await setupRelease();
  const { organizationId, t } = org;
  const admin = org.as(ADMIN);
  const addStage = (name: string, semanticStatus: Phase) =>
    admin.mutation(api.organizations.status_mutations.create, {
      color: "blue",
      name,
      organizationId,
      semanticStatus,
    });
  const removeStage = (
    id: Id<"organizationStatuses">,
    moveToStatusId: Id<"organizationStatuses">
  ) =>
    admin.mutation(api.organizations.status_mutations.remove, {
      id,
      moveToStatusId,
    });
  const fill = (stageId: Id<"organizationStatuses">, status: Phase) =>
    t.run(async (ctx) => {
      for (let index = 0; index < REQUEST_COUNT; index++) {
        await seedFeedback(ctx, organizationId, {
          organizationStatusId: stageId,
          status,
        });
      }
    });
  const countIn = async (stageId: Id<"organizationStatuses">) => {
    const requests = await t.run((ctx) => ctx.db.query("feedback").collect());
    return requests.filter(
      ({ organizationStatusId }) => organizationStatusId === stageId
    ).length;
  };
  const request = () => t.run((ctx) => ctx.db.get(org.feedbackId));
  const settle = () => t.finishAllScheduledFunctions(vi.runAllTimers);
  return {
    ...org,
    addStage,
    admin,
    countIn,
    fill,
    removeStage,
    request,
    settle,
  };
};

test("requests on their way to a stage that is deleted meanwhile go to its successor", async () => {
  const { addStage, countIn, fill, removeStage, settle } = await setup();
  const backlog = await addStage("Backlog", "open");
  const soon = await addStage("Soon", "planned");
  const next = await addStage("Next", "planned");
  await fill(next, "planned");

  await removeStage(next, soon);
  await removeStage(soon, backlog);
  await settle();

  expect(await countIn(backlog)).toBe(REQUEST_COUNT);
});

test("a stage deleted through the API hands over every request and scheduled release", async () => {
  const { addStage, countIn, fill, organizationId, releaseId, settle, t } =
    await setup();
  const soon = await addStage("Soon", "planned");
  const next = await addStage("Next", "planned");
  await fill(next, "planned");
  await t.run((ctx) =>
    ctx.db.patch(releaseId, {
      announcement: { ...EVERYBODY, moveRequestsTo: next },
    })
  );

  await t.mutation(internal.admin_api.statuses.deleteStatus, {
    organizationId,
    statusId: next,
  });
  await settle();

  expect(await countIn(soon)).toBe(REQUEST_COUNT);
  const release = await t.run((ctx) => ctx.db.get(releaseId));
  expect(release?.announcement?.moveRequestsTo).toBe(soon);
});

describe("undoing a publish after the old stage of its request was deleted", () => {
  const setupPublished = async () => {
    const org = await setup();
    const soon = await org.addStage("Soon", "planned");
    const next = await org.addStage("Next", "planned");
    const shipped = await org.addStage("Shipped", "completed");
    await org.t.run((ctx) =>
      ctx.db.patch(org.feedbackId, {
        organizationStatusId: next,
        status: "planned",
      })
    );
    await org.publish({ ...EVERYBODY, moveRequestsTo: shipped });
    const undo = () =>
      org.admin.mutation(api.changelog.actions.undoPublish, {
        id: org.releaseId,
      });
    return { ...org, next, shipped, soon, undo };
  };

  test("puts it in the stage that took over", async () => {
    const { addStage, next, removeStage, request, soon, undo } =
      await setupPublished();
    const backlog = await addStage("Backlog", "open");
    await removeStage(next, soon);
    await removeStage(soon, backlog);

    await undo();

    const undone = await request();
    expect(undone).toMatchObject({
      organizationStatusId: backlog,
      status: "open",
    });
    expect(undone?.completedAt).toBeUndefined();
  });

  test("leaves it where it is when nobody knows which stage took over", async () => {
    const { next, request, shipped, t, undo } = await setupPublished();
    await t.run((ctx) => ctx.db.delete(next));

    await undo();

    expect(await request()).toMatchObject({
      completedAt: expect.any(Number),
      organizationStatusId: shipped,
      status: "completed",
    });
  });

  test("keeps to the phase its old stage has now", async () => {
    const { admin, next, request, undo } = await setupPublished();
    await admin.mutation(api.organizations.status_mutations.update, {
      id: next,
      semanticStatus: "in_progress",
    });

    await undo();

    expect(await request()).toMatchObject({
      organizationStatusId: next,
      status: "in_progress",
    });
  });
});
