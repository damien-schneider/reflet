import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { storedDay } from "../shared/calendar_day";
import type { DemoContext } from "./people";
import { DAY } from "./people";
import type { DemoRequestIds } from "./requests";
import { requestId } from "./requests";

interface DemoRelease {
  daysAgo: number;
  description: string;
  requests: string[];
  title: string;
  version: string;
}

const PUBLISHED_RELEASES: DemoRelease[] = [
  {
    daysAgo: 20,
    description:
      "Your report now arrives every Monday morning, with the filters you saved.\n\n## What’s new\n\n- Pick a report, a day and who receives it.\n- Every email links back to the live report.\n\n## Fixed\n\n- Uploads over 20 MB finish, even on a slow connection.",
    requests: ["monday-report", "large-uploads"],
    title: "Reports in your inbox",
    version: "4.1",
  },
  {
    daysAgo: 58,
    description:
      "Filters stay where you left them, on every list.\n\n- Open an item, go back, and the list is as you left it.\n- Share a filtered list by copying its link.",
    requests: ["saved-filters"],
    title: "Filters that stay put",
    version: "4.0",
  },
];

const insertRelease = async (
  ctx: MutationCtx,
  demo: DemoContext,
  release: DemoRelease
): Promise<Id<"releases">> => {
  const publishedAt = demo.now - release.daysAgo * DAY;
  return await ctx.db.insert("releases", {
    createdAt: publishedAt - 3 * DAY,
    description: release.description,
    notifiedAt: publishedAt,
    organizationId: demo.organizationId,
    publishedAt,
    title: release.title,
    updatedAt: publishedAt,
    version: release.version,
  });
};

const seedReleases = async (
  ctx: MutationCtx,
  demo: DemoContext,
  requests: DemoRequestIds
) => {
  for (const release of PUBLISHED_RELEASES) {
    const releaseId = await insertRelease(ctx, demo, release);
    for (const key of release.requests) {
      await ctx.db.insert("releaseFeedback", {
        createdAt: demo.now,
        feedbackId: requestId(requests, key),
        releaseId,
      });
    }
  }
  const draftId = await ctx.db.insert("releases", {
    createdAt: demo.now - 2 * DAY,
    description:
      "The dashboard follows your system setting. A switch in Settings keeps it light or dark, for wall displays too.",
    organizationId: demo.organizationId,
    title: "Dark mode for the dashboard",
    updatedAt: demo.now - DAY,
    version: "4.2",
  });
  await ctx.db.insert("releaseFeedback", {
    createdAt: demo.now,
    feedbackId: requestId(requests, "dark-mode"),
    releaseId: draftId,
  });
};

export const seedShip = async (
  ctx: MutationCtx,
  demo: DemoContext,
  requests: DemoRequestIds
) => {
  await seedReleases(ctx, demo, requests);
  const milestoneId = await ctx.db.insert("milestones", {
    color: "green",
    createdAt: demo.now - 30 * DAY,
    isPublic: true,
    name: "January 4.2",
    order: 0,
    organizationId: demo.organizationId,
    status: "active",
    targetDate: storedDay(demo.now + 25 * DAY),
    timeHorizon: "next_month",
    updatedAt: demo.now,
  });
  for (const key of ["dark-mode", "export-csv"]) {
    await ctx.db.insert("milestoneFeedback", {
      addedAt: demo.now,
      feedbackId: requestId(requests, key),
      milestoneId,
    });
  }
  await ctx.db.insert("duplicatePairs", {
    detectedAt: demo.now - DAY,
    feedbackIdA: requestId(requests, "system-theme"),
    feedbackIdB: requestId(requests, "dark-mode"),
    organizationId: demo.organizationId,
    similarityScore: 0.91,
    status: "pending",
  });
  for (const index of Array.from({ length: 38 }, (_, position) => position)) {
    await ctx.db.insert("changelogSubscribers", {
      email: `reader${index + 1}@customers.example`,
      organizationId: demo.organizationId,
      subscribedAt: demo.now - index * DAY,
      unsubscribeToken: `demo-reader-${demo.organizationId}-${index}`,
    });
  }
};
