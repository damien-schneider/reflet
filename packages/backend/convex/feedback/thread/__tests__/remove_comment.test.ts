/// <reference types="vite/client" />
import { describe, expect, test } from "vitest";
import { api, internal } from "../../../_generated/api";
import type { Id } from "../../../_generated/dataModel";
import { seedFeedback } from "../../../test.fixtures";
import {
  CUSTOMER,
  requestDoc,
  setupWorkspace,
} from "../../__tests__/workspace.fixtures";

const setup = async () => {
  const workspace = await setupWorkspace();
  const { organizationId, t } = workspace;
  const feedbackId = await t.run((ctx) =>
    seedFeedback(ctx, organizationId, {
      authorId: CUSTOMER._id,
      downvoteCount: 0,
      upvoteCount: 0,
    })
  );
  type Viewer = Pick<typeof workspace.admin, "mutation" | "query">;
  const say = (
    who: Viewer,
    body: string,
    comment: { isInternal?: boolean; parentId?: Id<"comments"> } = {}
  ) =>
    who.mutation(api.feedback.comments.create, {
      body,
      feedbackId,
      ...comment,
    });
  const remove = (who: Viewer, id: Id<"comments">) =>
    who.mutation(api.feedback.comments.remove, { id });
  const read = (who: Pick<Viewer, "query">) =>
    who.query(api.feedback.comments.list, { feedbackId });
  const bodies = async (who: Pick<Viewer, "query">) =>
    (await read(who)).map(({ body }) => body);
  const inTheApi = () =>
    t.query(internal.feedback.api_public.listCommentsByOrganization, {
      feedbackId,
      organizationId,
    });
  return { ...workspace, bodies, feedbackId, inTheApi, read, remove, say };
};

describe("a customer deletes their own comment", () => {
  test("the answers to it stay, its words, name and files do not", async () => {
    const { admin, customer, feedbackId, inTheApi, read, remove, say, t } =
      await setup();
    const question = await say(customer, "My phone number is private");
    await t.run((ctx) =>
      ctx.db.patch(question, { attachments: ["https://files.test/me.png"] })
    );
    const answer = await say(admin, "Planned for May", { parentId: question });
    await say(admin, "Big account", { isInternal: true, parentId: question });

    await remove(customer, question);

    const [placeholder, ...rest] = await read(admin);
    expect(placeholder).toMatchObject({
      _id: question,
      attachments: [],
      body: "Comment deleted",
      canEdit: false,
      deletedAt: expect.any(Number),
      isTeam: false,
    });
    expect(placeholder?.author).toBeUndefined();
    expect(rest.map(({ body }) => body)).toEqual([
      "Planned for May",
      "Big account",
    ]);
    const [forCustomer] = await read(customer);
    expect(forCustomer).toMatchObject({ canDelete: false, canEdit: false });
    expect(await inTheApi()).toMatchObject([
      {
        author: null,
        body: "Comment deleted",
        deletedAt: expect.any(Number),
        replies: [{ body: "Planned for May", id: answer }],
      },
    ]);
    const stored = await t.run((ctx) => ctx.db.get(question));
    expect(JSON.stringify(stored)).not.toMatch(/phone|me\.png|user_customer/);
    const request = await requestDoc(t, feedbackId);
    expect(request.commentCount).toBe(1);
    expect(request.firstAnsweredAt).toBeDefined();
  });

  test("it goes away when nobody answered it", async () => {
    const { customer, feedbackId, read, remove, say, t } = await setup();
    const id = await say(customer, "Never mind");
    await remove(customer, id);
    expect(await read(customer)).toEqual([]);
    expect((await requestDoc(t, feedbackId)).commentCount).toBe(0);
  });

  test("a team note under it is no reason to show others an empty place", async () => {
    const { bodies, customer, inTheApi, member, remove, say, t } =
      await setup();
    const id = await say(customer, "Never mind");
    await say(member, "Call them", { isInternal: true, parentId: id });

    await remove(customer, id);

    expect(await bodies(member)).toEqual(["Comment deleted", "Call them"]);
    expect(await bodies(customer)).toEqual([]);
    expect(await bodies(t)).toEqual([]);
    expect(await inTheApi()).toEqual([]);
  });

  test("the empty place goes with the last answer under it", async () => {
    const { bodies, customer, member, outsider, remove, say, t } =
      await setup();
    const first = await say(customer, "one");
    const second = await say(outsider, "two", { parentId: first });
    const third = await say(member, "three", { parentId: second });

    await remove(customer, first);
    await remove(outsider, second);
    expect(await bodies(t)).toEqual([
      "Comment deleted",
      "Comment deleted",
      "three",
    ]);

    await remove(member, third);
    expect(await t.run((ctx) => ctx.db.query("comments").collect())).toEqual(
      []
    );
  });
});

describe("whole threads", () => {
  test("only an admin takes the answers along, also from under an empty place", async () => {
    const { admin, bodies, customer, feedbackId, member, remove, say, t } =
      await setup();
    const own = await say(member, "We will look");
    await say(customer, "Thanks", { parentId: own });
    await remove(member, own);
    expect(await bodies(customer)).toEqual(["Comment deleted", "Thanks"]);
    // The answer that counted is gone, and nobody else on the team wrote one.
    expect((await requestDoc(t, feedbackId)).firstAnsweredAt).toBeUndefined();

    await expect(remove(customer, own)).rejects.toThrow(
      "Only its author or an admin can delete this comment"
    );
    await remove(admin, own);

    expect(await bodies(admin)).toEqual([]);
    expect((await requestDoc(t, feedbackId)).commentCount).toBe(0);
  });
});

test("nothing can be done to a deleted comment", async () => {
  const { admin, customer, feedbackId, organizationId, remove, say, t } =
    await setup();
  const id = await say(customer, "one");
  await say(admin, "two", { parentId: id });
  await remove(customer, id);

  await expect(
    customer.mutation(api.feedback.comments.update, { body: "back", id })
  ).rejects.toThrow("Only its author can change this comment");
  await expect(say(customer, "three", { parentId: id })).rejects.toThrow(
    "you’re replying to no longer exists"
  );
  const target = { commentId: id, organizationId };
  await expect(
    t.mutation(internal.admin_api.feedback.updateComment, {
      ...target,
      body: "back",
    })
  ).rejects.toThrow("Comment not found");
  await expect(
    t.mutation(internal.admin_api.feedback.markCommentOfficial, {
      ...target,
      isOfficial: true,
    })
  ).rejects.toThrow("Comment not found");
  await t.mutation(internal.admin_api.feedback.deleteComment, target);
  expect((await requestDoc(t, feedbackId)).commentCount).toBe(0);
});
