import { afterEach, describe, expect, test, vi } from "vitest";
import { internal } from "../../_generated/api";
import { setupTest } from "../../test.helpers";

const OWNER = { _id: "owner", email: "owner@example.com" };
const SEED = { ownerEmail: OWNER.email, plan: "free", slug: "acme" } as const;

describe("demo seed", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  test("refuses to run unless the deployment allows it", async () => {
    const t = setupTest({ authUsers: [OWNER] });

    await expect(t.mutation(internal.demo.seed.run, SEED)).rejects.toThrow(
      "Demo data is off"
    );
  });

  test("asks for an account first", async () => {
    vi.stubEnv("ALLOW_DEMO_SEED", "true");
    const t = setupTest();

    await expect(t.mutation(internal.demo.seed.run, SEED)).rejects.toThrow(
      "Sign up with owner@example.com first"
    );
  });

  test("keeps stored vote counts in step with the votes", async () => {
    vi.stubEnv("ALLOW_DEMO_SEED", "true");
    const t = setupTest({ authUsers: [OWNER] });

    const { organizationId } = await t.mutation(internal.demo.seed.run, SEED);

    const counts = await t.run(async (ctx) => {
      const requests = await ctx.db
        .query("feedback")
        .withIndex("by_organization", (q) =>
          q.eq("organizationId", organizationId)
        )
        .take(100);
      return await Promise.all(
        requests.map(async (request) => {
          const votes = await ctx.db
            .query("feedbackVotes")
            .withIndex("by_feedback", (q) => q.eq("feedbackId", request._id))
            .take(200);
          const net = votes.reduce(
            (total, { voteType }) => total + (voteType === "upvote" ? 1 : -1),
            0
          );
          return { net, stored: request.voteCount };
        })
      );
    });

    expect(counts.length).toBeGreaterThan(10);
    for (const { net, stored } of counts) {
      expect(net).toBe(stored);
    }
  });
});
