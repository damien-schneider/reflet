import { describe, expect, it } from "vitest";
import { computeDashboardNavigation } from "@/features/dashboard/lib/routing/dashboard-navigation";

const makeOrg = (slug: string, role: string | null = "owner") => ({
  _id: `org_${slug}`,
  name: slug,
  role,
  slug,
});

describe("computeDashboardNavigation", () => {
  describe("when data is loading (undefined)", () => {
    it("should not redirect when organizations is undefined", () => {
      const result = computeDashboardNavigation({
        org: null,
        organizations: undefined,
        orgSlug: "my-organization",
      });
      expect(result.redirectTo).toBeNull();
      expect(result.orgNotAccessible).toBe(false);
    });

    it("should not redirect when org is undefined (loading)", () => {
      const result = computeDashboardNavigation({
        org: undefined,
        organizations: [makeOrg("my-organization")],
        orgSlug: "my-organization",
      });
      expect(result.redirectTo).toBeNull();
      expect(result.orgNotAccessible).toBe(false);
    });
  });

  describe("on /dashboard (no orgSlug)", () => {
    it("should auto-select when there is exactly one organization", () => {
      const result = computeDashboardNavigation({
        activeOrg: makeOrg("my-organization"),
        org: undefined,
        organizations: [makeOrg("my-organization")],
        orgSlug: undefined,
      });
      expect(result.redirectTo).toBe("/dashboard/my-organization");
    });

    it("opens a workspace that was just created where it is set up", () => {
      const brandNew = { ...makeOrg("brand-new"), setup: "welcome" as const };
      const { redirectTo } = computeDashboardNavigation({
        activeOrg: brandNew,
        org: undefined,
        organizations: [brandNew],
        orgSlug: undefined,
      });
      expect(redirectTo).toBe("/dashboard/brand-new/start");
    });

    it("opens it on its requests once the first question is answered", () => {
      const answered = { ...makeOrg("new"), setup: "checklist" as const };
      const { redirectTo } = computeDashboardNavigation({
        activeOrg: answered,
        org: undefined,
        organizations: [answered],
        orgSlug: undefined,
      });
      expect(redirectTo).toBe("/dashboard/new");
    });

    it("should not auto-select when there are multiple organizations", () => {
      const result = computeDashboardNavigation({
        org: undefined,
        organizations: [makeOrg("org-a"), makeOrg("org-b")],
        orgSlug: undefined,
      });
      expect(result.redirectTo).toBeNull();
    });
  });

  describe("on /dashboard/:orgSlug - MUST NEVER redirect", () => {
    it("should never redirect when org is loaded with valid role", () => {
      const result = computeDashboardNavigation({
        org: makeOrg("my-organization", "owner"),
        organizations: [makeOrg("my-organization")],
        orgSlug: "my-organization",
      });
      expect(result.redirectTo).toBeNull();
      expect(result.orgNotAccessible).toBe(false);
    });

    it("should never redirect when org is null but slug is in user list", () => {
      const result = computeDashboardNavigation({
        org: null,
        organizations: [makeOrg("my-organization")],
        orgSlug: "my-organization",
      });
      expect(result.redirectTo).toBeNull();
      expect(result.orgNotAccessible).toBe(false);
    });

    it("should never redirect when org has role:null but slug is in user list", () => {
      const result = computeDashboardNavigation({
        org: makeOrg("my-organization", null),
        organizations: [makeOrg("my-organization")],
        orgSlug: "my-organization",
      });
      expect(result.redirectTo).toBeNull();
      expect(result.orgNotAccessible).toBe(false);
    });

    it("should never redirect even when org is genuinely inaccessible", () => {
      const result = computeDashboardNavigation({
        org: null,
        organizations: [makeOrg("my-organization")],
        orgSlug: "other-org",
      });
      expect(result.redirectTo).toBeNull();
      expect(result.orgNotAccessible).toBe(true);
    });

    it("should never redirect when organizations is empty (auth not ready)", () => {
      const result = computeDashboardNavigation({
        org: null,
        organizations: [],
        orgSlug: "my-organization",
      });
      expect(result.redirectTo).toBeNull();
      expect(result.orgNotAccessible).toBe(false);
    });
  });

  describe("orgNotAccessible detection", () => {
    it("should be true when org has no role and slug not in user list", () => {
      const result = computeDashboardNavigation({
        org: makeOrg("public-org", null),
        organizations: [makeOrg("my-organization")],
        orgSlug: "public-org",
      });
      expect(result.orgNotAccessible).toBe(true);
    });
  });

  describe("hasOrganizations", () => {
    it("should be true when organizations has entries", () => {
      const result = computeDashboardNavigation({
        org: undefined,
        organizations: [makeOrg("my-org")],
        orgSlug: undefined,
      });
      expect(result.hasOrganizations).toBe(true);
    });

    it("should be false when organizations is empty", () => {
      const result = computeDashboardNavigation({
        org: undefined,
        organizations: [],
        orgSlug: undefined,
      });
      expect(result.hasOrganizations).toBe(false);
    });

    it("should be false when organizations is undefined", () => {
      const result = computeDashboardNavigation({
        org: undefined,
        organizations: undefined,
        orgSlug: undefined,
      });
      expect(result.hasOrganizations).toBe(false);
    });
  });

  describe("after the organization was renamed", () => {
    it("moves an old dashboard link to the same page under the new slug", () => {
      const result = computeDashboardNavigation({
        org: makeOrg("acme-labs", "owner"),
        organizations: [makeOrg("acme-labs")],
        orgSlug: "acme",
        pathname: "/dashboard/acme/project/general",
      });
      expect(result.redirectTo).toBe("/dashboard/acme-labs/project/general");
      expect(result.orgNotAccessible).toBe(false);
    });
  });
});
