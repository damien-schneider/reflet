/// <reference types="vite/client" />

import { expect, test } from "vitest";
import { api } from "../../_generated/api";
import type { Doc, Id } from "../../_generated/dataModel";
import { setupWorkspace } from "../../feedback/__tests__/workspace.fixtures";
import { seedFeedback } from "../../test.fixtures";

const setup = async () => {
  const { member, organizationId, outsider, t } = await setupWorkspace();
  const now = Date.now();
  const milestone = (name: string) =>
    t.run((ctx) =>
      ctx.db.insert("milestones", {
        color: "blue",
        createdAt: now,
        isPublic: true,
        name,
        order: 0,
        organizationId,
        status: "active",
        timeHorizon: "now",
        updatedAt: now,
      })
    );
  const request = (title: string, overrides: Partial<Doc<"feedback">> = {}) =>
    t.run((ctx) => seedFeedback(ctx, organizationId, { title, ...overrides }));
  const ship = (feedbackId: Id<"feedback">) =>
    t.run(async (ctx) => {
      const releaseId = await ctx.db.insert("releases", {
        createdAt: now,
        organizationId,
        title: "4.2",
        updatedAt: now,
      });
      await ctx.db.insert("releaseFeedback", {
        createdAt: now,
        feedbackId,
        releaseId,
      });
    });
  const plan = (feedbackId: Id<"feedback">, milestoneId: Id<"milestones">) =>
    t.run((ctx) =>
      ctx.db.insert("milestoneFeedback", {
        addedAt: now,
        feedbackId,
        milestoneId,
      })
    );
  const search = async (
    linkTo: Id<"milestones"> | "release",
    text = "",
    reader = member
  ) =>
    (
      await reader.query(api.duplicates.compare.search, {
        linkTo,
        organizationId,
        text,
      })
    ).map(({ title }) => title);
  return { milestone, outsider, plan, request, search, ship };
};

test("a release is offered what no release carries, the newest first", async () => {
  const { request, search, ship } = await setup();
  await request("Export to CSV");
  await ship(await request("Export to PDF"));
  await request("Dark mode");

  expect(await search("release")).toEqual(["Dark mode", "Export to CSV"]);
  expect(await search("release", "export")).toEqual(["Export to CSV"]);
});

test("a milestone is offered what it does not hold, whatever others hold", async () => {
  const { milestone, plan, request, search } = await setup();
  const spring = await milestone("Spring");
  const summer = await milestone("Summer");
  await plan(await request("Export to CSV"), spring);
  await plan(await request("Export to PDF"), summer);

  expect(await search(spring)).toEqual(["Export to PDF"]);
  expect(await search(spring, "export")).toEqual(["Export to PDF"]);
  expect(await search(summer)).toEqual(["Export to CSV"]);
});

test("the trash and merged requests are never offered", async () => {
  const { request, search } = await setup();
  await request("Export to CSV");
  await request("Export to XLS", { deletedAt: 1 });
  await request("Export to TSV", { isMerged: true });

  expect(await search("release")).toEqual(["Export to CSV"]);
  expect(await search("release", "export")).toEqual(["Export to CSV"]);
});

test("a long workspace is answered with a short list, past what is linked", async () => {
  const { request, search, ship } = await setup();
  for (let index = 0; index < 12; index++) {
    await request(`Older ${index}`);
  }
  for (let index = 0; index < 12; index++) {
    await ship(await request(`Shipped ${index}`));
  }

  expect(await search("release")).toEqual(
    [11, 10, 9, 8, 7, 6, 5, 4].map((index) => `Older ${index}`)
  );
});

test("is for the team", async () => {
  const { outsider, search } = await setup();
  await expect(search("release", "", outsider)).rejects.toThrow(
    "You don’t have access to this workspace"
  );
});
