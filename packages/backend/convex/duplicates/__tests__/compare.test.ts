/// <reference types="vite/client" />
import { describe, expect, test } from "vitest";
import { api } from "../../_generated/api";
import type { Doc, Id } from "../../_generated/dataModel";
import {
  CUSTOMER,
  setupWorkspace,
} from "../../feedback/__tests__/workspace.fixtures";
import { seedFeedback } from "../../test.fixtures";

const NO_ACCESS = "You don’t have access to this workspace";

const setup = async () => {
  const workspace = await setupWorkspace();
  const { organizationId, otherOrganizationId, t } = workspace;
  const request = (
    overrides: Partial<Doc<"feedback">>,
    owner: Id<"organizations"> = organizationId
  ) => t.run((ctx) => seedFeedback(ctx, owner, overrides));
  const pair = (
    feedbackIdA: Id<"feedback">,
    feedbackIdB: Id<"feedback">,
    similarityScore: number
  ) =>
    t.run((ctx) =>
      ctx.db.insert("duplicatePairs", {
        detectedAt: 1,
        feedbackIdA,
        feedbackIdB,
        organizationId,
        similarityScore,
        status: "pending",
      })
    );
  const dark = await request({
    authorId: CUSTOMER._id,
    description: "My **evenings** are too bright",
    title: "Dark mode",
    voteCount: 9,
  });
  const night = await request({
    createdAt: 1,
    status: "planned",
    title: "Night mode",
    voteCount: 2,
  });
  const foreign = await request({ title: "Dark mode" }, otherOrganizationId);
  return { ...workspace, dark, foreign, night, pair, request };
};

describe("the queue of similar requests", () => {
  test("shows the closest pair first, then the most wanted, with who asked", async () => {
    const { dark, member, night, organizationId, pair, request } =
      await setup();
    const small = await request({ title: "Export", voteCount: 1 });
    const loud = await request({ title: "Export to CSV", voteCount: 30 });
    const quietPair = await pair(dark, small, 0.8);
    const loudPair = await pair(small, loud, 0.8);
    const closest = await pair(dark, night, 0.95);

    const pairs = await member.query(
      api.duplicates.merge.getPendingDuplicates,
      {
        organizationId,
      }
    );

    expect(pairs.map((item) => item._id)).toEqual([
      closest,
      loudPair,
      quietPair,
    ]);
    expect(pairs[0]).toMatchObject({
      feedbackA: {
        askedFrom: "portal",
        author: {
          email: CUSTOMER.email,
          kind: "customer",
          name: "Sofia Klein",
        },
        excerpt: "My evenings are too bright",
        publication: "approved",
        upvoteCount: 9,
      },
      suggestion: { because: "stage", stays: night },
    });
  });

  test("not the same can be taken back", async () => {
    const { dark, member, night, organizationId, outsider, pair } =
      await setup();
    const pairId = await pair(dark, night, 0.9);
    const count = async () =>
      (
        await member.query(api.duplicates.merge.getPendingDuplicates, {
          organizationId,
        })
      ).length;
    await member.mutation(api.duplicates.merge.resolveDuplicate, {
      action: "reject",
      pairId,
    });
    expect(await count()).toBe(0);
    await expect(
      outsider.mutation(api.duplicates.merge.reopenDuplicate, { pairId })
    ).rejects.toThrow(NO_ACCESS);
    await member.mutation(api.duplicates.merge.reopenDuplicate, { pairId });
    expect(await count()).toBe(1);
  });

  test("a merged pair is settled for good", async () => {
    const { admin, dark, night, pair } = await setup();
    const pairId = await pair(dark, night, 0.9);
    await admin.mutation(api.duplicates.merge.mergeFeedback, {
      pairId,
      sourceFeedbackId: dark,
      targetFeedbackId: night,
    });
    await expect(
      admin.mutation(api.duplicates.merge.reopenDuplicate, { pairId })
    ).rejects.toThrow("These two are merged already.");
  });
});

describe("comparing two requests", () => {
  test("works for any two, with a suggestion for the one that stays", async () => {
    const { admin, dark, member, night, pair, request } = await setup();
    const older = await request({ createdAt: 1, title: "A", voteCount: 1 });
    const newer = await request({ createdAt: 2, title: "B", voteCount: 1 });
    const pairId = await pair(night, dark, 0.9);

    expect(
      await member.query(api.duplicates.compare.get, {
        firstId: dark,
        secondId: night,
      })
    ).toMatchObject({
      canMerge: false,
      first: { _id: dark },
      pairId,
      second: { _id: night },
      similarityScore: 0.9,
      suggestion: { because: "stage", stays: night },
    });
    expect(
      await admin.query(api.duplicates.compare.get, {
        firstId: newer,
        secondId: older,
      })
    ).toMatchObject({
      canMerge: true,
      pairId: null,
      suggestion: { because: "age", stays: older },
    });
    expect(
      await admin.query(api.duplicates.compare.get, {
        firstId: older,
        secondId: dark,
      })
    ).toMatchObject({ suggestion: { because: "votes", stays: dark } });
  });

  test("suggests the public one, however far the other one is", async () => {
    const { admin, dark, request } = await setup();
    const popular = { status: "in_progress", voteCount: 40 } as const;
    const waiting = await request({ ...popular, isApproved: false });
    const teamOnly = await request({ ...popular, isInternal: true });
    for (const hidden of [waiting, teamOnly]) {
      expect(
        await admin.query(api.duplicates.compare.get, {
          firstId: hidden,
          secondId: dark,
        })
      ).toMatchObject({ suggestion: { because: "public", stays: dark } });
    }
    expect(
      await admin.query(api.duplicates.compare.get, {
        firstId: waiting,
        secondId: await request({ isInternal: true, voteCount: 2 }),
      })
    ).toMatchObject({ suggestion: { because: "stage", stays: waiting } });
  });

  test("never mixes workspaces and is only for members", async () => {
    const { admin, customer, dark, foreign, night, outsider } = await setup();
    const ids = { firstId: dark, secondId: night };
    const merge = { sourceFeedbackId: dark, targetFeedbackId: night };
    for (const visitor of [customer, outsider]) {
      await expect(
        visitor.query(api.duplicates.compare.get, ids)
      ).rejects.toThrow(NO_ACCESS);
      await expect(
        visitor.query(api.duplicates.compare.previewMerge, merge)
      ).rejects.toThrow(NO_ACCESS);
    }
    expect(
      await admin.query(api.duplicates.compare.get, {
        ...ids,
        secondId: foreign,
      })
    ).toBeNull();
    expect(
      await admin.query(api.duplicates.compare.previewMerge, {
        ...merge,
        targetFeedbackId: foreign,
      })
    ).toBeNull();
    expect(
      await admin.query(api.duplicates.compare.get, {
        ...ids,
        secondId: dark,
      })
    ).toBeNull();
  });
});

describe("finding a request to compare", () => {
  test("searches titles and words, private ones included, in one workspace", async () => {
    const { dark, member, night, organizationId, request } = await setup();
    const hidden = await request({
      isApproved: false,
      title: "Dark charts",
    });
    await request({ deletedAt: 1, title: "Dark emails" });
    const found = async (text: string, similarTo?: Id<"feedback">) => {
      const cards = await member.query(api.duplicates.compare.search, {
        organizationId,
        similarTo,
        text,
      });
      return cards.map((card) => card._id);
    };
    expect(new Set(await found("dark"))).toEqual(new Set([dark, hidden]));
    expect(await found("bright")).toEqual([dark]);
    expect(await found("", dark)).toContain(night);
    expect(await found("", dark)).not.toContain(dark);
    expect(await found("  ")).toEqual([]);
  });

  test("is only for members", async () => {
    const { customer, organizationId } = await setup();
    await expect(
      customer.query(api.duplicates.compare.search, {
        organizationId,
        text: "dark",
      })
    ).rejects.toThrow(NO_ACCESS);
  });
});
