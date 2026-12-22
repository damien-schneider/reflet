/// <reference types="vite/client" />
import { describe, expect, test } from "vitest";
import { seedFeedback, seedOrganization } from "../../test.fixtures";
import { setupTest } from "../../test.helpers";

const PUBLIC_KEY = "fb_pub_reads";

async function setup() {
  const t = setupTest();
  const ids = await t.run(async (ctx) => {
    const now = Date.now();
    const organizationId = await seedOrganization(ctx);
    await ctx.db.insert("organizationApiKeys", {
      createdAt: now,
      isActive: true,
      name: "Widget",
      organizationId,
      publicKey: PUBLIC_KEY,
      secretKeyHash: "c".repeat(64),
    });
    const stageId = await ctx.db.insert("organizationStatuses", {
      color: "blue",
      createdAt: now,
      name: "Building",
      order: 0,
      organizationId,
      semanticStatus: "in_progress",
      updatedAt: now,
    });
    return { organizationId, stageId };
  });
  const get = async (path: string) => {
    const response = await t.fetch(path, {
      headers: { Authorization: `Bearer ${PUBLIC_KEY}` },
    });
    return await response.json();
  };
  return { ...ids, get, t };
}

describe("public board reads", () => {
  test("roadmap items keep their fields and gain an excerpt and a comment count", async () => {
    const { get, organizationId, stageId, t } = await setup();
    const feedbackId = await t.run((ctx) =>
      seedFeedback(ctx, organizationId, {
        commentCount: 3,
        description: "It is **too bright** at night",
        organizationStatusId: stageId,
        status: "in_progress",
        title: "Dark mode",
        voteCount: 7,
      })
    );
    const { lanes } = await get("/api/v1/feedback/roadmap");
    expect(lanes).toMatchObject([
      {
        items: [
          {
            commentCount: 3,
            excerpt: "It is too bright at night",
            id: feedbackId,
            status: "in_progress",
            title: "Dark mode",
            voteCount: 7,
          },
        ],
        name: "Building",
        semanticStatus: "in_progress",
      },
    ]);
  });

  test("hidden requests don't crowd out the similar public ones", async () => {
    const { get, organizationId, t } = await setup();
    await t.run(async (ctx) => {
      for (let i = 0; i < 5; i++) {
        await seedFeedback(ctx, organizationId, {
          isApproved: false,
          title: `Export hidden ${i}`,
        });
      }
      await seedFeedback(ctx, organizationId, { title: "Export public" });
    });
    const similar = await get("/api/v1/feedback/similar?title=export");
    expect(JSON.stringify(similar)).toContain("Export public");
    expect(JSON.stringify(similar)).not.toContain("hidden");
  });
});
