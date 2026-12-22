/// <reference types="vite/client" />
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { api } from "../../_generated/api";
import type { Doc, Id } from "../../_generated/dataModel";
import type { MutationCtx } from "../../_generated/server";
import { compareInLane } from "../../roadmap/lane_order";
import {
  scheduledFunctionNames,
  seedFeedback,
  seedGithubConnection,
  seedGithubIssue,
  seedOrganization,
} from "../../test.fixtures";
import { SCHEDULER_SLACK_MS, setupTest } from "../../test.helpers";
import { SETTLE_DELAY_MS } from "../roadmap_moves";
import { changeFeedbackStatus } from "../status_change";

const MEMBER = { _id: "user_member", email: "member@example.com" };
const AUTHOR = {
  _id: "user_author",
  email: "author@example.com",
  name: "Sofia",
};
const OUTSIDER = { _id: "user_outsider", email: "outsider@example.com" };
const CLOSE_ISSUE = "integrations/github/issue_promote:closeIssue";

const seedStage = (
  ctx: MutationCtx,
  organizationId: Id<"organizations">,
  stage: Pick<Doc<"organizationStatuses">, "name" | "order" | "semanticStatus">
) =>
  ctx.db.insert("organizationStatuses", {
    ...stage,
    color: "blue",
    createdAt: Date.now(),
    organizationId,
    updatedAt: Date.now(),
  });

const setup = async () => {
  const t = setupTest({ authUsers: [MEMBER, AUTHOR, OUTSIDER] });
  const seeded = await t.run(async (ctx) => {
    const organizationId = await seedOrganization(ctx);
    await ctx.db.insert("organizationMembers", {
      createdAt: Date.now(),
      organizationId,
      role: "member",
      userId: MEMBER._id,
    });
    const backlog = await seedStage(ctx, organizationId, {
      name: "Backlog",
      order: 0,
      semanticStatus: "open",
    });
    const planned = await seedStage(ctx, organizationId, {
      name: "Planned",
      order: 1,
      semanticStatus: "planned",
    });
    const done = await seedStage(ctx, organizationId, {
      name: "Done",
      order: 2,
      semanticStatus: "completed",
    });
    const feedbackId = await seedFeedback(ctx, organizationId, {
      authorId: AUTHOR._id,
      claimedAt: Date.now(),
      claimedBy: "robin",
      organizationStatusId: backlog,
      title: "Dark mode",
    });
    return { backlog, done, feedbackId, organizationId, planned };
  });
  const as = (userId: string) =>
    t.withIdentity({ sessionId: userId, subject: userId });
  const move = (
    organizationStatusId: Id<"organizationStatuses">,
    drop: { afterId?: Id<"feedback">; beforeId?: Id<"feedback"> } = {},
    feedbackId = seeded.feedbackId
  ) =>
    as(MEMBER._id).mutation(api.feedback.roadmap_moves.moveOnRoadmap, {
      ...drop,
      feedbackId,
      organizationStatusId,
    });
  const settle = async () => {
    vi.advanceTimersByTime(SETTLE_DELAY_MS + SCHEDULER_SLACK_MS);
    await t.finishInProgressScheduledFunctions();
  };
  const authorNotifications = () =>
    t.run((ctx) =>
      ctx.db
        .query("notifications")
        .withIndex("by_user", (q) => q.eq("userId", AUTHOR._id))
        .collect()
    );
  const request = () => t.run((ctx) => ctx.db.get(seeded.feedbackId));
  const history = () =>
    t.run((ctx) =>
      ctx.db
        .query("activityLogs")
        .withIndex("by_feedback", (q) => q.eq("feedbackId", seeded.feedbackId))
        .collect()
    );
  return {
    ...seeded,
    as,
    authorNotifications,
    history,
    move,
    request,
    settle,
    t,
  };
};

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("moving a request on the roadmap", () => {
  test("shows at once and tells the author, GitHub and the history when it settles", async () => {
    const {
      authorNotifications,
      done,
      feedbackId,
      history,
      move,
      organizationId,
      request,
      settle,
      t,
    } = await setup();
    await t.run(async (ctx) => {
      const connection = await seedGithubConnection(ctx, organizationId);
      await seedGithubIssue(ctx, organizationId, {
        githubConnectionId: connection,
        refletFeedbackId: feedbackId,
      });
    });

    expect(await move(done)).toMatchObject({
      moved: true,
      notifies: { name: "Sofia" },
    });

    expect(await request()).toMatchObject({
      organizationStatusId: done,
      status: "completed",
    });
    expect(await authorNotifications()).toEqual([]);
    expect(await history()).toEqual([]);

    await settle();

    expect(await authorNotifications()).toMatchObject([
      { title: "Your feedback is now Done" },
    ]);
    expect(await history()).toHaveLength(1);
    expect(await t.run((ctx) => scheduledFunctionNames(ctx))).toContain(
      CLOSE_ISSUE
    );
    const settled = await request();
    expect(settled?.claimedBy).toBeUndefined();
    expect(settled?.completedAt).toBeTypeOf("number");
    expect(settled?.firstAnsweredAt).toBeTypeOf("number");
  });

  test("undone before it settles, nobody hears about it and the claim stays", async () => {
    const {
      as,
      authorNotifications,
      backlog,
      done,
      history,
      move,
      request,
      settle,
    } = await setup();

    const { undo } = await move(done);
    expect(undo).toMatchObject({ organizationStatusId: backlog });
    if (undo) {
      await as(MEMBER._id).mutation(
        api.feedback.roadmap_moves.moveOnRoadmap,
        undo
      );
    }
    await settle();

    const restored = await request();
    expect(restored).toMatchObject({
      claimedBy: "robin",
      organizationStatusId: backlog,
      status: "open",
    });
    expect(restored?.completedAt).toBeUndefined();
    expect(restored?.firstAnsweredAt).toBeUndefined();
    expect(await authorNotifications()).toEqual([]);
    expect(await history()).toEqual([]);
  });

  test("moved twice in a row, the author hears only about the last stage", async () => {
    const { authorNotifications, done, history, move, planned, settle } =
      await setup();

    await move(done);
    await move(planned);
    await settle();

    expect(await authorNotifications()).toMatchObject([
      { title: "Your feedback is now Planned" },
    ]);
    const [entry] = await history();
    expect(JSON.parse(entry?.details ?? "{}")).toMatchObject({
      newStatus: "planned",
      oldStatus: "open",
    });
  });

  test("says that nobody is told when the mover or a visitor wrote the request", async () => {
    const { done, feedbackId, move, planned, t } = await setup();

    await t.run((ctx) => ctx.db.patch(feedbackId, { authorId: MEMBER._id }));
    expect((await move(done)).notifies).toBeNull();

    await t.run((ctx) => ctx.db.patch(feedbackId, { authorId: undefined }));
    expect((await move(planned)).notifies).toBeNull();
  });

  test("a finished request dragged out and back keeps the date it was finished", async () => {
    const { done, feedbackId, move, planned, request, t } = await setup();
    const finishedAt = Date.now() - 1000;
    await t.run((ctx) =>
      ctx.db.patch(feedbackId, {
        completedAt: finishedAt,
        organizationStatusId: done,
        status: "completed",
      })
    );

    await move(planned);
    await move(done);

    expect((await request())?.completedAt).toBe(finishedAt);
  });

  test("keeps that date as well when something else than the board puts it back", async () => {
    const { done, feedbackId, move, planned, request, t } = await setup();
    const finishedAt = Date.now() - 1000;
    await t.run((ctx) =>
      ctx.db.patch(feedbackId, {
        completedAt: finishedAt,
        organizationStatusId: done,
        status: "completed",
      })
    );

    await move(planned);
    await t.run(async (ctx) => {
      const moved = await ctx.db.get(feedbackId);
      if (moved) {
        await changeFeedbackStatus(ctx, moved, {
          actorId: MEMBER._id,
          organizationStatusId: done,
          source: "api",
        });
      }
    });

    expect((await request())?.completedAt).toBe(finishedAt);
  });

  test("a stage set elsewhere while a move is pending is told once", async () => {
    const { authorNotifications, done, feedbackId, move, planned, settle, t } =
      await setup();

    await move(done);
    await t.run(async (ctx) => {
      const feedback = await ctx.db.get(feedbackId);
      if (feedback) {
        await changeFeedbackStatus(ctx, feedback, {
          actorId: MEMBER._id,
          organizationStatusId: planned,
          source: "user",
        });
      }
    });
    await settle();

    expect(await authorNotifications()).toMatchObject([
      { title: "Your feedback is now Planned" },
    ]);
  });

  test("only members of the workspace may move, and only to its own stages", async () => {
    const { as, done, feedbackId, move, t } = await setup();
    const foreignStage = await t.run(async (ctx) =>
      seedStage(ctx, await seedOrganization(ctx, { slug: "other" }), {
        name: "Theirs",
        order: 0,
        semanticStatus: "planned",
      })
    );

    for (const userId of [OUTSIDER._id, AUTHOR._id]) {
      await expect(
        as(userId).mutation(api.feedback.roadmap_moves.moveOnRoadmap, {
          feedbackId,
          organizationStatusId: done,
        })
      ).rejects.toThrow("You don't have access to this organization");
    }
    await expect(
      t.mutation(api.feedback.roadmap_moves.moveOnRoadmap, {
        feedbackId,
        organizationStatusId: done,
      })
    ).rejects.toThrow("Not authenticated");
    await expect(move(foreignStage)).rejects.toThrow(
      "Invalid status for this organization"
    );
  });
});

describe("order inside a stage", () => {
  const seedLane = async () => {
    const base = await setup();
    const ids = await base.t.run(async (ctx) => {
      const seed = (title: string, voteCount: number) =>
        seedFeedback(ctx, base.organizationId, {
          organizationStatusId: base.planned,
          status: "planned",
          title,
          voteCount,
        });
      return {
        a: await seed("A", 9),
        b: await seed("B", 7),
        c: await seed("C", 5),
        d: await seed("D", 3),
      };
    });
    const lane = async () => {
      const cards = await base.t.run((ctx) =>
        ctx.db
          .query("feedback")
          .withIndex("by_org_status_id", (q) =>
            q.eq("organizationStatusId", base.planned)
          )
          .collect()
      );
      return cards.sort(compareInLane).map((card) => card.title);
    };
    return { ...base, ids, lane };
  };

  test("a request lands where it was dropped, among requests nobody ordered yet", async () => {
    const { ids, lane, move, planned } = await seedLane();

    await move(planned, { beforeId: ids.c });
    expect(await lane()).toEqual(["A", "B", "Dark mode", "C", "D"]);

    await move(planned, { beforeId: ids.a });
    expect(await lane()).toEqual(["Dark mode", "A", "B", "C", "D"]);

    await move(planned, { afterId: ids.d });
    expect(await lane()).toEqual(["A", "B", "C", "D", "Dark mode"]);

    await move(planned, { afterId: ids.a }, ids.d);
    expect(await lane()).toEqual(["A", "D", "B", "C", "Dark mode"]);
  });

  test("dropped on the stage itself, a request takes its place by votes", async () => {
    const { feedbackId, lane, move, planned, t } = await seedLane();
    await t.run((ctx) => ctx.db.patch(feedbackId, { voteCount: 6 }));

    await move(planned);

    expect(await lane()).toEqual(["A", "B", "Dark mode", "C", "D"]);
  });

  test("undo puts a hand-placed request back between its neighbours", async () => {
    const { as, done, ids, lane, move, planned } = await seedLane();
    await move(planned, { beforeId: ids.c });

    const { undo } = await move(done);
    expect(await lane()).toEqual(["A", "B", "C", "D"]);
    if (undo) {
      await as(MEMBER._id).mutation(
        api.feedback.roadmap_moves.moveOnRoadmap,
        undo
      );
    }

    expect(await lane()).toEqual(["A", "B", "Dark mode", "C", "D"]);
  });

  test("only the order changed, so nothing is announced", async () => {
    const { authorNotifications, ids, move, planned, settle } =
      await seedLane();
    await move(planned);
    await settle();
    const before = await authorNotifications();

    expect(await move(planned, { beforeId: ids.a })).toMatchObject({
      moved: false,
    });
    await settle();

    expect(await authorNotifications()).toEqual(before);
  });
});
