import { api } from "@reflet/backend/convex/_generated/api";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("convex/react", () => import("@/testing/fake-convex"));
vi.mock("next/navigation", () => import("@/testing/fake-navigation"));
vi.mock("@/features/organizations/hooks/use-active-organization", () => ({
  useRememberOrganization: () => vi.fn(),
}));

import { WorkspacesHome } from "@/features/organizations/components/home/workspaces-home";
import { answer, answerPart, resetConvex } from "@/testing/fake-convex";
import { visit } from "@/testing/fake-navigation";

const { list } = api.organizations.queries;
const acme = {
  _id: "org1",
  isPublic: true,
  memberCount: 1,
  name: "Acme",
  plan: "free",
  role: "owner",
  setup: null,
  slug: "acme",
  subscriptionTier: "pro",
  waiting: { conversations: 2, reviews: 1 },
} as const;

beforeEach(() => {
  resetConvex();
  visit("/dashboard/workspaces");
  answer(api.organizations.invitations.listMyPendingInvitations, []);
});

describe("WorkspacesHome", () => {
  it("says what waits, and the plan that counts today", () => {
    const quiet = { conversations: 0, reviews: 0 };
    answerPart(list, [
      acme,
      { ...acme, _id: "org2", name: "Beta", slug: "beta", waiting: quiet },
    ]);
    render(<WorkspacesHome />);
    expect(
      screen.getByText("You are in 2 workspaces. One needs an answer.")
    ).toBeVisible();
    expect(screen.getByRole("link", { name: "Acme" })).toHaveAttribute(
      "href",
      "/dashboard/acme"
    );
    expect(screen.getAllByText("1 member, Free, Public page")).toHaveLength(2);
  });

  it("tells two workspaces with one name apart by their address", () => {
    answerPart(list, [acme, { ...acme, _id: "org2", slug: "acme-2" }]);
    render(<WorkspacesHome />);
    expect(screen.getByRole("link", { name: "Acme, acme" })).toBeVisible();
    expect(screen.getByRole("link", { name: "Acme, acme-2" })).toBeVisible();
  });

  it("shows that the list is on its way", () => {
    render(<WorkspacesHome />);
    expect(screen.getByText("Loading workspaces")).toBeInTheDocument();
  });

  it("starts with the name of the first one when there is none", () => {
    answer(list, []);
    render(<WorkspacesHome />);
    expect(
      screen.getByRole("heading", { level: 1, name: "Welcome to Reflet" })
    ).toBeVisible();
    expect(
      screen.getByRole("textbox", { name: "Name of your product or team" })
    ).toBeVisible();
  });
});
