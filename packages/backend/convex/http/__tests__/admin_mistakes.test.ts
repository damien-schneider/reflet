/// <reference types="vite/client" />
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import type { Records } from "./admin_routes.fixtures";
import { ADMIN_PREFIX, setupAdminApi } from "./admin_routes.fixtures";

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

interface Mistake {
  body: (records: Records) => Record<string, unknown>;
  error: string;
  path: string;
  status: number;
}

const MISTAKES: Record<string, Mistake> = {
  "a duplicate tag": {
    body: () => ({ color: "blue", name: "Bug" }),
    error: "A tag with the slug bug already exists",
    path: "tag/create",
    status: 409,
  },
  "a reply under a comment of another request": {
    body: ({ commentId, targetFeedbackId }) => ({
      body: "Thanks",
      feedbackId: targetFeedbackId,
      parentId: commentId,
    }),
    error: "The comment you’re replying to no longer exists.",
    path: "comment/create",
    status: 400,
  },
  "a schedule in the past": {
    body: ({ releaseId }) => ({ releaseId, scheduledPublishAt: 1 }),
    error: "Scheduled time must be in the future",
    path: "release/schedule",
    status: 400,
  },
  "a stage that is not of the named kind": {
    body: ({ feedbackId, statusId }) => ({
      feedbackId,
      status: "open",
      statusId,
    }),
    error: "The stage doesn’t match the status",
    path: "feedback/set-status",
    status: 400,
  },
  "an assignee from outside": {
    body: ({ feedbackId }) => ({ assigneeId: "stranger", feedbackId }),
    error: "Assignee is not a member of this workspace",
    path: "feedback/assign",
    status: 400,
  },
  "an empty comment": {
    body: ({ feedbackId }) => ({ body: "  ", feedbackId }),
    error: "Comment body can’t be empty",
    path: "comment/create",
    status: 400,
  },
  "merging a request into itself": {
    body: ({ feedbackId }) => ({
      sourceFeedbackId: feedbackId,
      targetFeedbackId: feedbackId,
    }),
    error: "Pick another request to merge into.",
    path: "duplicate/merge",
    status: 400,
  },
  "removing the last stage of a kind": {
    body: ({ statusId }) => ({ statusId }),
    error: "This is the last stage of its kind. Keep at least one.",
    path: "status/delete",
    status: 409,
  },
  "restoring what was not deleted": {
    body: ({ feedbackId }) => ({ feedbackId }),
    error: "Feedback is not deleted",
    path: "feedback/restore",
    status: 409,
  },
  "unscheduling what was not scheduled": {
    body: ({ releaseId }) => ({ releaseId }),
    error: "Release is not scheduled",
    path: "release/cancel-schedule",
    status: 409,
  },
};

describe("an admin route names the mistake", () => {
  test.each(Object.entries(MISTAKES))("%s", async (_name, mistake) => {
    const { records, send } = await setupAdminApi();
    const answer = await send(`${ADMIN_PREFIX}${mistake.path}`, {
      body: JSON.stringify(mistake.body(records)),
    });
    expect(answer).toEqual({ error: mistake.error, status: mistake.status });
  });

  const inviteUntilRefused = async (
    { send, t }: Awaited<ReturnType<typeof setupAdminApi>>,
    keepsInvitations: boolean
  ) => {
    for (let index = 0; index < 200; index += 1) {
      const answer = await send(`${ADMIN_PREFIX}invitation/create`, {
        body: JSON.stringify({ email: `person${index}@acme.test` }),
      });
      if (answer.status !== 200) {
        return answer;
      }
      if (!keepsInvitations) {
        await t.run(async (ctx) => {
          for (const { _id } of await ctx.db.query("invitations").collect()) {
            await ctx.db.delete(_id);
          }
        });
      }
    }
  };

  test("no seat left", async () => {
    const answer = await inviteUntilRefused(await setupAdminApi(), true);
    expect(answer?.status).toBe(400);
    expect(answer?.error).toMatch(/^The Free plan holds 3 members/);
  });

  test("too many invitations", async () => {
    expect(await inviteUntilRefused(await setupAdminApi(), false)).toEqual({
      error: "Too many requests. Try again later.",
      status: 429,
    });
  });
});
