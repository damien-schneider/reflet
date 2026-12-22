/// <reference types="vite/client" />
import { describe, expect, test } from "vitest";
import { api } from "../../_generated/api";
import { ADA, HIDDEN, MEMBER, setupPortal, titles } from "./portal.fixtures";

const DAY_MS = 86_400_000;

describe("portal.listRoadmap", () => {
  test("puts stages in order, with the newest shipped first", async () => {
    const { add, addStage, organizationId, t } = await setupPortal();
    const shipped = await addStage("Shipped", "completed", 0);
    const beta = await addStage("Beta", "in_progress", 3);
    const building = await addStage("Building", "in_progress", 2);
    const planned = await addStage("Planned", "planned", 1);
    const review = await addStage("Review", "under_review", 4);
    const inbox = await addStage("Inbox", "open", 5);
    const closed = await addStage("Closed", "closed", 6);
    const now = Date.now();
    for (let i = 0; i < 12; i++) {
      await add(`Shipped ${i}`, {
        completedAt: now - i * DAY_MS,
        organizationStatusId: shipped,
        status: "completed",
      });
    }
    await add("Second", {
      organizationStatusId: planned,
      roadmapOrder: 2,
      voteCount: 9,
    });
    await add("First", { organizationStatusId: planned, roadmapOrder: 1 });
    await add("In review", { organizationStatusId: review, voteCount: 1 });
    await add("New but loved", { organizationStatusId: inbox, voteCount: 4 });
    await add("No", { organizationStatusId: closed, voteCount: 50 });
    for (const [title, fields] of HIDDEN) {
      await add(title, { ...fields, organizationStatusId: building });
    }
    await add("Trying it", { organizationStatusId: beta });

    const roadmap = await t.query(api.feedback.portal.listRoadmap, {
      organizationId,
    });
    expect(roadmap.lanes.map((lane) => [lane.stage.name, lane.total])).toEqual([
      ["Planned", 2],
      ["Building", 0],
      ["Beta", 1],
      ["Shipped", 12],
    ]);
    const [plannedLane, , , shippedLane] = roadmap.lanes;
    expect(plannedLane && titles(plannedLane)).toEqual(["First", "Second"]);
    expect(shippedLane?.items).toHaveLength(10);
    expect(shippedLane?.items[0]).toMatchObject({
      shippedAt: now,
      title: "Shipped 0",
    });
    expect(roadmap.inReview.total).toBe(2);
    expect(titles(roadmap.inReview)).toEqual(["New but loved", "In review"]);
  });

  test("a private roadmap is for members", async () => {
    const { add, addStage, as, organizationId, t } = await setupPortal({
      isPublic: false,
    });
    await add("Soon", {
      organizationStatusId: await addStage("Planned", "planned"),
    });
    const args = { organizationId };
    for (const client of [t, as(ADA)]) {
      expect(await client.query(api.feedback.portal.listRoadmap, args)).toEqual(
        { inReview: { items: [], total: 0 }, lanes: [] }
      );
    }
    const mine = await as(MEMBER).query(api.feedback.portal.listRoadmap, args);
    expect(mine.lanes[0]?.total).toBe(1);
  });
});
