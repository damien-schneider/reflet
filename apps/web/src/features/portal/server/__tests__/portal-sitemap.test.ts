import { beforeEach, expect, it, vi } from "vitest";
import { portalSitemap } from "@/features/portal/server/portal-sitemap";
import { BASE_URL } from "@/lib/seo-config";

const answers = vi.hoisted((): { current: Record<string, unknown> } => ({
  current: {},
}));

vi.mock("@reflet/backend/convex/_generated/api", () => ({
  api: {
    sitemap_public: {
      getPublicFeedbackForSitemap: "ideas",
      getPublicOrgSlugs: "workspaces",
      getPublicReleasesForSitemap: "releases",
    },
  },
}));

vi.mock("convex/nextjs", () => ({
  fetchQuery: (name: string) =>
    name in answers.current
      ? Promise.resolve(answers.current[name])
      : Promise.reject(new Error("offline")),
}));

const urls = async () =>
  (await portalSitemap()).map(({ url }) => url.replace(BASE_URL, ""));

beforeEach(() => {
  answers.current = {
    ideas: [{ feedbackId: "idea_1", orgSlug: "acme", updatedAt: 1 }],
    releases: [{ orgSlug: "acme", releaseId: "release_1", updatedAt: 1 }],
    workspaces: [{ hasStatusPage: true, slug: "acme", updatedAt: 1 }],
  };
});

it("lists every page of a public portal", async () => {
  expect(await urls()).toEqual([
    "/acme",
    "/acme/roadmap",
    "/acme/changelog",
    "/acme/status",
    "/acme/feedback/idea_1",
    "/acme/changelog/release_1",
  ]);
});

it("leaves out a status page that has nothing to show", async () => {
  answers.current.workspaces = [
    { hasStatusPage: false, slug: "acme", updatedAt: 1 },
  ];
  expect(await urls()).not.toContain("/acme/status");
});

it("is empty when the backend cannot be reached", async () => {
  answers.current = {};
  expect(await urls()).toEqual([]);
});
