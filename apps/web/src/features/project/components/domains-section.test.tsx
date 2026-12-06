import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { render, screen } from "@testing-library/react";
import { getFunctionName } from "convex/server";
import { afterEach, describe, expect, it, vi } from "vitest";

interface TestState {
  domain: {
    customDomain?: string;
    customDomainStatus: string;
    isPublic: boolean;
    slug: string;
  };
  tier: string;
}

const state = vi.hoisted<TestState>(() => ({
  domain: {
    customDomain: "feedback.acme.com",
    customDomainStatus: "pending_verification",
    isPublic: true,
    slug: "acme",
  },
  tier: "free",
}));

vi.mock("convex/react", () => ({
  useMutation: () => vi.fn(),
  useQuery: (query: Parameters<typeof getFunctionName>[0]) =>
    getFunctionName(query) === "billing/queries:getStatus"
      ? { tier: state.tier }
      : state.domain,
}));

import { DomainsSection } from "./domains-section";

const isOrganizationId = (value: string): value is Id<"organizations"> =>
  value.length > 0;

const renderSection = (isAdmin: boolean) => {
  const organizationId = "org1";
  if (!isOrganizationId(organizationId)) {
    throw new Error("Test organization needs an id");
  }
  return render(
    <DomainsSection
      isAdmin={isAdmin}
      organizationId={organizationId}
      orgSlug="acme"
    />
  );
};

afterEach(() => {
  state.domain.customDomain = "feedback.acme.com";
  state.domain.isPublic = true;
  state.tier = "free";
});

describe("DomainsSection", () => {
  it("keeps a domain added on Pro visible and removable after a downgrade", () => {
    renderSection(true);

    expect(screen.getByRole("button", { name: "Remove" })).toBeEnabled();
    expect(
      screen.getByRole("button", { name: "Check verification" })
    ).toBeEnabled();
    expect(screen.getByText(/Custom domains are part of Pro/)).toBeVisible();
  });

  it("offers the add form only to Pro organizations without a domain", () => {
    state.domain.customDomain = undefined;
    state.tier = "pro";
    renderSection(true);

    expect(screen.getByLabelText("Domain")).toBeEnabled();
    expect(screen.queryByText(/Custom domains are part of Pro/)).toBeNull();
  });

  it("does not let members run admin-only domain actions", () => {
    state.tier = "pro";
    renderSection(false);

    expect(
      screen.getByRole("button", { name: "Check verification" })
    ).toBeDisabled();
    expect(screen.getByRole("button", { name: "Remove" })).toBeDisabled();
    expect(
      screen.getByText("Only admins and owners can manage custom domains.")
    ).toBeVisible();
  });

  it("does not call the subdomain active while the organization is private", () => {
    state.domain.isPublic = false;
    renderSection(true);

    expect(screen.queryByText("Active")).toBeNull();
    expect(screen.getByText("Your organization is private")).toBeVisible();
  });
});
