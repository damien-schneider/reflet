/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import { describe, expect, test } from "vitest";
import { api } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import schema from "./schema";
import { seedFeedback, seedOrganization } from "./test.fixtures";

const modules = import.meta.glob("./**/*.ts");

describe("sitemap_public", () => {
  test("getPublicOrgSlugs returns only public orgs", async () => {
    const t = convexTest(schema, modules);

    await t.run(async (ctx) => {
      await ctx.db.insert("organizations", {
        createdAt: Date.now(),
        isPublic: true,
        name: "Public Org",
        slug: "public-org",
        subscriptionStatus: "none",
        subscriptionTier: "free",
      });
      await ctx.db.insert("organizations", {
        createdAt: Date.now(),
        isPublic: false,
        name: "Private Org",
        slug: "private-org",
        subscriptionStatus: "none",
        subscriptionTier: "free",
      });
    });

    const result = await t.query(api.sitemap_public.getPublicOrgSlugs, {});
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({
      hasStatusPage: false,
      slug: "public-org",
    });
  });

  test("getPublicFeedbackForSitemap returns approved feedback from public orgs", async () => {
    const t = convexTest(schema, modules);

    await t.run(async (ctx) => {
      const orgId = await ctx.db.insert("organizations", {
        createdAt: Date.now(),
        isPublic: true,
        name: "Public Org",
        slug: "public-org",
        subscriptionStatus: "none",
        subscriptionTier: "free",
      });

      await ctx.db.insert("feedback", {
        commentCount: 0,
        createdAt: Date.now(),
        description: "Test",
        isApproved: true,
        isPinned: false,
        organizationId: orgId,
        status: "open",
        title: "Approved feedback",
        updatedAt: Date.now(),
        voteCount: 0,
      });

      await ctx.db.insert("feedback", {
        commentCount: 0,
        createdAt: Date.now(),
        description: "Test",
        isApproved: false,
        isPinned: false,
        organizationId: orgId,
        status: "open",
        title: "Unapproved feedback",
        updatedAt: Date.now(),
        voteCount: 0,
      });

      await ctx.db.insert("feedback", {
        commentCount: 0,
        createdAt: Date.now(),
        deletedAt: Date.now(),
        description: "Test",
        isApproved: true,
        isPinned: false,
        organizationId: orgId,
        status: "open",
        title: "Deleted feedback",
        updatedAt: Date.now(),
        voteCount: 0,
      });
    });

    const result = await t.query(
      api.sitemap_public.getPublicFeedbackForSitemap,
      {}
    );
    expect(result).toHaveLength(1);
    expect(result[0]?.orgSlug).toBe("public-org");
  });

  test("getPublicFeedbackForSitemap skips rejected and merged feedback", async () => {
    const t = convexTest(schema, modules);
    await t.run(async (ctx) => {
      const orgId = await seedOrganization(ctx);
      await seedFeedback(ctx, orgId, { publicationRejectedAt: Date.now() });
      await seedFeedback(ctx, orgId, { isMerged: true });
    });
    expect(
      await t.query(api.sitemap_public.getPublicFeedbackForSitemap, {})
    ).toEqual([]);
  });

  test("getPublicReleasesForSitemap returns published releases of public orgs", async () => {
    const t = convexTest(schema, modules);
    const releaseId = await t.run(async (ctx) => {
      const publicId = await seedOrganization(ctx);
      const privateId = await seedOrganization(ctx, {
        isPublic: false,
        slug: "private",
      });
      const add = (
        organizationId: Id<"organizations">,
        fields: { publishedAt?: number; version: string }
      ) =>
        ctx.db.insert("releases", {
          createdAt: 1,
          organizationId,
          title: "Release",
          updatedAt: 2,
          ...fields,
        });
      await add(publicId, { version: "2.0.0" });
      await add(privateId, { publishedAt: 5, version: "9.0.0" });
      return await add(publicId, { publishedAt: 5, version: "1.0.0" });
    });
    expect(
      await t.query(api.sitemap_public.getPublicReleasesForSitemap, {})
    ).toEqual([{ orgSlug: "acme", releaseId, updatedAt: 2, version: "1.0.0" }]);
  });
});
