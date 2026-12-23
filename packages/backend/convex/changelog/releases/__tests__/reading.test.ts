/// <reference types="vite/client" />
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "../../../_generated/api";
import type { Doc } from "../../../_generated/dataModel";
import { seedFeedback, seedOrganization } from "../../../test.fixtures";
import {
  ADMIN,
  MEMBER,
  OUTSIDER,
  setupRelease,
} from "../../announcements/__tests__/release.fixtures";

const NOON = Date.UTC(2026, 5, 1, 12);

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOON);
});

afterEach(() => {
  vi.useRealTimers();
});

type Release = Awaited<ReturnType<typeof setupRelease>>;

const addRelease = (org: Release, overrides: Partial<Doc<"releases">>) =>
  org.t.run((ctx) =>
    ctx.db.insert("releases", {
      createdAt: NOON,
      organizationId: org.organizationId,
      title: "Release",
      updatedAt: NOON,
      ...overrides,
    })
  );

const listFor = (org: Release, user = MEMBER) =>
  org.as(user).query(api.changelog.releases.list.forTeam, {
    organizationId: org.organizationId,
  });

describe("the releases the team sees", () => {
  test("come as light rows, what is next first", async () => {
    const org = await setupRelease();
    const later = await addRelease(org, { scheduledPublishAt: NOON + 2 });
    const sooner = await addRelease(org, { scheduledPublishAt: NOON + 1 });
    const old = await addRelease(org, { publishedAt: 1 });
    const recent = await addRelease(org, { publishedAt: 2 });

    const { published, unpublished } = await listFor(org);

    expect(unpublished.map(({ id }) => id)).toEqual([
      sooner,
      later,
      org.releaseId,
    ]);
    expect(published.map(({ id }) => id)).toEqual([recent, old]);
    expect(unpublished[2]).toEqual({
      author: null,
      createdAt: NOON,
      excerpt: "Reflet now follows your system theme.",
      hasPendingDraft: false,
      id: org.releaseId,
      origin: "written",
      requestCount: 1,
      title: "Night shift",
      updatedAt: NOON,
      version: "v1.2.0",
    });
  });

  test("say who wrote them and where they come from", async () => {
    const org = await setupRelease();
    const written = await org
      .as(ADMIN)
      .mutation(api.changelog.mutations.create, {
        organizationId: org.organizationId,
        title: "By hand",
      });
    const github = await addRelease(org, { syncedFromGithub: true });
    const imported = await addRelease(org, { retroactivelyGenerated: true });
    const ai = await addRelease(org, {});
    await org.t.run(async (ctx) => {
      for (const status of ["applied", "pending"] as const) {
        await ctx.db.insert("releaseDrafts", {
          createdAt: NOON,
          description: "Notes",
          organizationId: org.organizationId,
          origin: "ai",
          releaseId: ai,
          status,
        });
      }
    });

    const { unpublished } = await listFor(org);
    const rowOf = (id: string) => unpublished.find((row) => row.id === id);

    expect(rowOf(written)).toMatchObject({
      author: { id: ADMIN._id },
      origin: "written",
    });
    expect(rowOf(github)?.origin).toBe("github");
    expect(rowOf(imported)?.origin).toBe("import");
    expect(rowOf(ai)).toMatchObject({ hasPendingDraft: true, origin: "ai" });
  });

  test("are not for an outsider", async () => {
    const org = await setupRelease();

    await expect(listFor(org, OUTSIDER)).rejects.toThrow("access");
    expect(
      await org
        .as(OUTSIDER)
        .query(api.changelog.releases.written_for.forRelease, {
          releaseId: org.releaseId,
        })
    ).toBeNull();
  });
});

test("the team sees who asked for what a release was written for", async () => {
  const org = await setupRelease();
  const externalUserId = await org.externalUser({
    name: "Ada",
    verified: true,
  });
  await org.t.run((ctx) =>
    ctx.db.patch(org.feedbackId, { externalUserId, voteCount: 12 })
  );

  expect(
    await org.as(MEMBER).query(api.changelog.releases.written_for.forRelease, {
      releaseId: org.releaseId,
    })
  ).toEqual([
    {
      id: org.feedbackId,
      isInternal: false,
      requesterName: "Ada",
      semanticStatus: "open",
      title: "Dark mode",
      voteCount: 12,
    },
  ]);
});

describe("the page of one release", () => {
  const publishedTrio = async (
    overrides: Partial<Doc<"organizations">> = {}
  ) => {
    const org = await setupRelease({ organization: overrides });
    await addRelease(org, { publishedAt: 1, title: "Before" });
    await addRelease(org, { publishedAt: 3, title: "After" });
    await org.t.run(async (ctx) => {
      await ctx.db.patch(org.releaseId, { publishedAt: 2 });
      const internalRequest = await seedFeedback(ctx, org.organizationId, {
        isInternal: true,
      });
      await ctx.db.insert("releaseFeedback", {
        createdAt: NOON,
        feedbackId: internalRequest,
        releaseId: org.releaseId,
      });
    });
    return org;
  };

  test("opens by id or version, with its neighbours and public requests", async () => {
    const org = await publishedTrio();
    const page = (release: string) =>
      org.t.query(api.changelog.releases.permalink.getPublished, {
        organizationId: org.organizationId,
        release,
      });

    const byId = await page(org.releaseId);

    expect(byId).toMatchObject({
      next: { title: "After" },
      previous: { title: "Before" },
      requests: [{ id: org.feedbackId, title: "Dark mode" }],
      title: "Night shift",
    });
    expect(await page("v1.2.0")).toEqual(byId);
    expect(await page("v9.9.9")).toBeNull();
  });

  test("stays closed for a draft, a private workspace and another workspace", async () => {
    const draft = await setupRelease();
    const hidden = await publishedTrio({ isPublic: false });
    const page = (
      { as, organizationId, releaseId }: Release,
      user = OUTSIDER
    ) =>
      as(user).query(api.changelog.releases.permalink.getPublished, {
        organizationId,
        release: releaseId,
      });

    expect(await page(draft)).toBeNull();
    expect(await page(hidden)).toBeNull();
    expect(await page(hidden, MEMBER)).not.toBeNull();
    const organizationId = await hidden.t.run((ctx) =>
      seedOrganization(ctx, { slug: "other" })
    );
    expect(await page({ ...hidden, organizationId })).toBeNull();
  });
});

describe("a milestone of a release", () => {
  test("is set and cleared by an admin, from the same workspace only", async () => {
    const org = await setupRelease();
    const milestoneIn = (organizationId: typeof org.organizationId) =>
      org.t.run((ctx) =>
        ctx.db.insert("milestones", {
          color: "blue",
          createdAt: NOON,
          isPublic: true,
          name: "Summer",
          order: 0,
          organizationId,
          status: "active",
          timeHorizon: "now",
          updatedAt: NOON,
        })
      );
    const own = await milestoneIn(org.organizationId);
    const foreign = await milestoneIn(
      await org.t.run((ctx) => seedOrganization(ctx, { slug: "other" }))
    );
    const setMilestone = (milestoneId: typeof own | null, user = ADMIN) =>
      org.as(user).mutation(api.changelog.mutations.update, {
        id: org.releaseId,
        milestoneId,
      });

    await setMilestone(own);
    expect((await org.release())?.milestoneId).toBe(own);
    await expect(setMilestone(foreign)).rejects.toThrow(
      "This milestone no longer exists"
    );
    await expect(setMilestone(null, MEMBER)).rejects.toThrow("admin");
    await setMilestone(null);
    expect((await org.release())?.milestoneId).toBeUndefined();
  });
});

test("a release sent before sending was counted gets its count once", async () => {
  const org = await setupRelease();
  await org.t.run(async (ctx) => {
    await ctx.db.patch(org.releaseId, { notifiedAt: NOON });
    await ctx.db.insert("emailSendLog", {
      emailType: "changelog_notification",
      organizationId: org.organizationId,
      releaseId: org.releaseId,
      sentAt: NOON,
      status: "sent",
      subject: "Night shift",
      to: "reader@acme.test",
    });
  });
  const backfill = () =>
    org.t.mutation(
      internal.changelog.releases.sent_count_backfill.backfillSentCount,
      {}
    );

  await backfill();
  expect((await org.release())?.sentCount).toBe(1);

  await org.t.run((ctx) => ctx.db.patch(org.releaseId, { sentCount: 7 }));
  await backfill();
  expect((await org.release())?.sentCount).toBe(7);
});
