/// <reference types="vite/client" />
import { expect, test } from "vitest";
import { api, internal } from "../../../_generated/api";
import type { Doc } from "../../../_generated/dataModel";
import {
  OWNER,
  setupSupportTeam,
} from "../../../support/__tests__/team.fixtures";

type Stage = Pick<Doc<"organizationStatuses">, "name" | "semanticStatus">;

test("a new workspace starts with stages in sentence case", async () => {
  const team = await setupSupportTeam();
  const { id } = await team
    .as(OWNER)
    .mutation(api.organizations.mutations.create, { name: "Second" });
  const names = await team.t.run(async (ctx) =>
    (
      await ctx.db
        .query("organizationStatuses")
        .withIndex("by_organization", (q) => q.eq("organizationId", id))
        .collect()
    ).map(({ name }) => name)
  );
  expect(names).toEqual(["Backlog", "Planned", "In progress", "Shipped"]);
});

test("only stages under exactly the former default name are renamed", async () => {
  const team = await setupSupportTeam();
  const stages: Stage[] = [
    { name: "In Progress", semanticStatus: "in_progress" },
    { name: "Under Review", semanticStatus: "under_review" },
    { name: "in progress!", semanticStatus: "in_progress" },
    { name: "Building", semanticStatus: "in_progress" },
    { name: "In Progress", semanticStatus: "planned" },
  ];
  const ids = await team.t.run(
    async (ctx) =>
      await Promise.all(
        stages.map((stage, order) =>
          ctx.db.insert("organizationStatuses", {
            ...stage,
            color: "blue",
            createdAt: 1,
            order,
            organizationId: team.organizationId,
            updatedAt: 1,
          })
        )
      )
  );
  for (const _run of ["first", "again"]) {
    await team.t.mutation(
      internal.organizations.stages.default_names_backfill.run,
      {}
    );
  }
  const names = await team.t.run(
    async (ctx) =>
      await Promise.all(ids.map(async (id) => (await ctx.db.get(id))?.name))
  );
  expect(names).toEqual([
    "In progress",
    "In review",
    "in progress!",
    "Building",
    "In Progress",
  ]);
});
