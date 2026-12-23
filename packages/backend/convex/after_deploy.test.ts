import { convexTest } from "convex-test";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { internal } from "./_generated/api";
import schema from "./schema";
import { modules } from "./test.helpers";

describe("run", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("starts every one-time backfill of the release once", async () => {
    const t = convexTest(schema, modules);
    await t.mutation(internal.after_deploy.run, {});

    const started = await t.run(async (ctx) =>
      (await ctx.db.system.query("_scheduled_functions").collect()).map(
        (job) => job.name
      )
    );
    expect(started.map((name) => name.replaceAll(".js", "")).sort()).toEqual([
      "changelog/releases/sent_count_backfill:backfillSentCount",
      "domains/backfill/pending_since:run",
      "feedback/backfill/contact_emails:run",
      "feedback/backfill/request_counters:run",
      "organizations/stages/default_names_backfill:run",
      "support/inbox/backfill:fillConversationFields",
    ]);
  });
});
