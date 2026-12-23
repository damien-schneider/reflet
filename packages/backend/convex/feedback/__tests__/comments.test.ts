/// <reference types="vite/client" />
import { describe, expect, test } from "vitest";
import { api, internal } from "../../_generated/api";
import type { Id } from "../../_generated/dataModel";
import { seedFeedback } from "../../test.fixtures";
import {
  ADMIN,
  CUSTOMER,
  MEMBER,
  requestDoc,
  seedExternalUser,
  setupWorkspace,
} from "./workspace.fixtures";

const FILE = "https://files.acme.test/settings.png";

const setup = async () => {
  const workspace = await setupWorkspace();
  const feedbackId = await workspace.t.run((ctx) =>
    seedFeedback(ctx, workspace.organizationId, {
      authorId: CUSTOMER._id,
      downvoteCount: 0,
      title: "Dark mode",
      upvoteCount: 0,
    })
  );
  return { ...workspace, feedbackId };
};

describe("editing", () => {
  test("an ordinary comment can be edited by the person who wrote it", async () => {
    const { customer, feedbackId, t } = await setup();
    const id = await customer.mutation(api.feedback.comments.create, {
      body: "Pleas",
      feedbackId,
    });

    await customer.mutation(api.feedback.comments.update, {
      body: "Please",
      id,
    });

    const [comment] = await t.query(api.feedback.comments.list, { feedbackId });
    expect(comment).toMatchObject({ body: "Please", isOfficial: false });
  });

  test("nobody edits what somebody else wrote, admins can delete it", async () => {
    const { admin, customer, feedbackId, member } = await setup();
    const id = await customer.mutation(api.feedback.comments.create, {
      body: "Please",
      feedbackId,
    });

    await expect(
      admin.mutation(api.feedback.comments.update, { body: "No", id })
    ).rejects.toThrow("Only its author can change this comment");
    await expect(
      member.mutation(api.feedback.comments.remove, { id })
    ).rejects.toThrow("Only its author or an admin can delete this comment");

    const rights = async (viewer: Pick<typeof admin, "query">) => {
      const [comment] = await viewer.query(api.feedback.comments.list, {
        feedbackId,
      });
      return { canDelete: comment?.canDelete, canEdit: comment?.canEdit };
    };
    expect(await rights(customer)).toEqual({ canDelete: true, canEdit: true });
    expect(await rights(admin)).toEqual({ canDelete: true, canEdit: false });
    expect(await rights(member)).toEqual({ canDelete: false, canEdit: false });

    await admin.mutation(api.feedback.comments.remove, { id });
    expect(
      await admin.query(api.feedback.comments.list, { feedbackId })
    ).toEqual([]);
  });
});

describe("team notes", () => {
  test("stay with the members, in every list and count", async () => {
    const { admin, customer, feedbackId, member, organizationId, t } =
      await setup();
    const noteId = await member.mutation(api.feedback.comments.create, {
      body: "Two enterprise deals wait for this",
      feedbackId,
      isInternal: true,
    });
    const replyId = await admin.mutation(api.feedback.comments.create, {
      body: "Then January",
      feedbackId,
      parentId: noteId,
    });

    const forTeam = await admin.query(api.feedback.comments.list, {
      feedbackId,
    });
    expect(forTeam.map(({ _id, isInternal }) => [_id, isInternal])).toEqual([
      [noteId, true],
      [replyId, true],
    ]);
    expect(
      await customer.query(api.feedback.comments.list, { feedbackId })
    ).toEqual([]);
    expect(await t.query(api.feedback.comments.list, { feedbackId })).toEqual(
      []
    );
    for (const includePrivateContext of [false, true]) {
      expect(
        await t.query(internal.feedback.api_public.listCommentsByOrganization, {
          feedbackId,
          includePrivateContext,
          organizationId,
        })
      ).toEqual([]);
    }
    const feedback = await requestDoc(t, feedbackId);
    expect(feedback.commentCount).toBe(0);
    expect(feedback.firstAnsweredAt).toBeUndefined();

    await admin.mutation(api.feedback.comments.remove, { id: noteId });
    expect((await requestDoc(t, feedbackId)).commentCount).toBe(0);
  });

  test("only members write them, and a customer cannot reply to one", async () => {
    const { customer, feedbackId, member, organizationId, t } = await setup();
    await expect(
      customer.mutation(api.feedback.comments.create, {
        body: "Psst",
        feedbackId,
        isInternal: true,
      })
    ).rejects.toThrow("Only the team can leave a team note");

    const noteId = await member.mutation(api.feedback.comments.create, {
      body: "For us",
      feedbackId,
      isInternal: true,
    });
    await expect(
      customer.mutation(api.feedback.comments.create, {
        body: "What note?",
        feedbackId,
        parentId: noteId,
      })
    ).rejects.toThrow("you’re replying to no longer exists");
    const externalUserId = await seedExternalUser(t, organizationId);
    await expect(
      t.mutation(internal.feedback.api_public_write.addCommentByOrganization, {
        body: "What note?",
        externalUserId,
        feedbackId,
        hasPrivateAccess: false,
        organizationId,
        parentId: noteId,
      })
    ).rejects.toThrow("you’re replying to no longer exists");
    await expect(
      t.mutation(internal.admin_api.comments.createComment, {
        body: "Done",
        feedbackId,
        organizationId,
        parentId: noteId,
      })
    ).rejects.toThrow("you’re replying to no longer exists");
  });

  test("a member who left can no longer touch the notes they wrote", async () => {
    const { feedbackId, member, t } = await setup();
    const id = await member.mutation(api.feedback.comments.create, {
      body: "For us",
      feedbackId,
      isInternal: true,
    });
    await t.run(async (ctx) => {
      for (const row of await ctx.db.query("organizationMembers").collect()) {
        if (row.userId === MEMBER._id) {
          await ctx.db.delete(row._id);
        }
      }
    });
    await expect(
      member.mutation(api.feedback.comments.update, { body: "Ours", id })
    ).rejects.toThrow("This comment no longer exists");
    await expect(
      member.mutation(api.feedback.comments.remove, { id })
    ).rejects.toThrow("This comment no longer exists");
  });
});

describe("who wrote it", () => {
  test("team, customer, widget user and key-authored replies are told apart", async () => {
    const { admin, customer, feedbackId, organizationId, t } = await setup();
    const externalUserId = await seedExternalUser(t, organizationId, {
      email: "ann@customer.test",
      metadata: { company: "Northwind" },
      name: "Ann",
      verified: true,
    });
    await customer.mutation(api.feedback.comments.create, {
      body: "Please",
      feedbackId,
    });
    await admin.mutation(api.feedback.comments.create, {
      body: "Planned",
      feedbackId,
    });
    await t.mutation(
      internal.feedback.api_public_write.addCommentByOrganization,
      {
        body: "Me too",
        externalUserId,
        feedbackId,
        hasPrivateAccess: false,
        organizationId,
      }
    );
    await t.mutation(internal.admin_api.comments.createComment, {
      body: "Shipped",
      feedbackId,
      organizationId,
    });

    const seenBy = async (viewer: Pick<typeof admin, "query">) => {
      const comments = await viewer.query(api.feedback.comments.list, {
        feedbackId,
      });
      return comments.map(({ author, isTeam, kind }) => ({
        company: author?.company,
        email: author?.email,
        isTeam,
        kind,
        name: author?.name,
      }));
    };
    expect(await seenBy(admin)).toEqual([
      {
        email: CUSTOMER.email,
        isTeam: false,
        kind: "customer",
        name: CUSTOMER.name,
      },
      { email: ADMIN.email, isTeam: true, kind: "team", name: ADMIN.name },
      {
        company: "Northwind",
        email: "ann@customer.test",
        isTeam: false,
        kind: "customer",
        name: "Ann",
      },
      { isTeam: true, kind: "cli", name: "Acme" },
    ]);
    const forVisitors = await seenBy(t);
    expect(forVisitors.map((row) => row.name)).toEqual([
      CUSTOMER.name,
      ADMIN.name,
      "Ann",
      "Acme",
    ]);
    expect(forVisitors.every((row) => !(row.email || row.company))).toBe(true);
  });

  test("the widget and the API show who replied for the team", async () => {
    const { admin, feedbackId, organizationId, t } = await setup();
    await admin.mutation(api.feedback.comments.create, {
      body: "Planned",
      feedbackId,
    });
    const [comment] = await t.query(
      internal.feedback.api_public.listCommentsByOrganization,
      { feedbackId, organizationId }
    );
    expect(comment).toMatchObject({
      author: { avatar: ADMIN.image, isExternal: false, name: ADMIN.name },
      isOfficial: false,
      isTeam: true,
    });
    expect(comment?.author?.email).toBeUndefined();
  });
});

describe("files", () => {
  test("a comment can carry files, within the limits of a request", async () => {
    const { member, feedbackId } = await setup();
    const send = (body: string, attachments: string[]) =>
      member.mutation(api.feedback.comments.create, {
        attachments,
        body,
        feedbackId,
      });
    const id = await send("", [FILE]);
    const [comment] = await member.query(api.feedback.comments.list, {
      feedbackId,
    });
    expect(comment?.attachments).toEqual([FILE]);

    await member.mutation(api.feedback.comments.update, {
      body: "Here is the screen",
      id,
    });
    const [edited] = await member.query(api.feedback.comments.list, {
      feedbackId,
    });
    expect(edited?.attachments).toEqual([FILE]);

    await expect(
      send("Too many", new Array<string>(11).fill(FILE))
    ).rejects.toThrow("Attach up to 10 files.");
    await expect(send("Nope", ["javascript:alert(1)"])).rejects.toThrow(
      "An attachment must be a web address"
    );
    await expect(send("  ", [])).rejects.toThrow(
      "Write something or attach a file"
    );
  });
});

describe("deleting", () => {
  test("takes the whole branch along and keeps the count true", async () => {
    const { admin, member, feedbackId, t } = await setup();
    const reply = (body: string, parentId?: Id<"comments">) =>
      member.mutation(api.feedback.comments.create, {
        body,
        feedbackId,
        parentId,
      });
    const root = await reply("one");
    const second = await reply("two", root);
    await reply("three", second);
    await reply("elsewhere");

    await admin.mutation(api.feedback.comments.remove, { id: root });

    expect((await requestDoc(t, feedbackId)).commentCount).toBe(1);
    const left = await admin.query(api.feedback.comments.list, { feedbackId });
    expect(left.map((comment) => comment.body)).toEqual(["elsewhere"]);
  });
});

test("nobody comments on a request in the trash", async () => {
  const { admin, feedbackId, t } = await setup();
  await t.run((ctx) => ctx.db.patch(feedbackId, { deletedAt: Date.now() }));
  await expect(
    admin.mutation(api.feedback.comments.create, { body: "Late", feedbackId })
  ).rejects.toThrow("This request no longer exists");
});
