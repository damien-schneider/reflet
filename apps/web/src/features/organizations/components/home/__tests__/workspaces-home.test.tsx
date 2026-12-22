import { render, screen } from "@testing-library/react";
import { getFunctionName } from "convex/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const acme = vi.hoisted(() => ({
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
}));
const server = vi.hoisted(() => ({
  workspaces: undefined as unknown[] | undefined,
}));

vi.mock("convex/react", () => ({
  useMutation: () => vi.fn(),
  useQuery: (query: Parameters<typeof getFunctionName>[0]) =>
    getFunctionName(query) === "organizations/queries:list"
      ? server.workspaces
      : [],
}));
vi.mock("next/navigation", () => ({
  usePathname: () => "/dashboard/workspaces",
  useRouter: () => ({ push: vi.fn() }),
}));
vi.mock("@/features/organizations/hooks/use-active-organization", () => ({
  useRememberOrganization: () => vi.fn(),
}));

import { WorkspacesHome } from "@/features/organizations/components/home/workspaces-home";

beforeEach(() => {
  server.workspaces = [acme];
});

describe("WorkspacesHome", () => {
  it("says what waits, and the plan that counts today", () => {
    const quiet = { conversations: 0, reviews: 0 };
    server.workspaces = [
      acme,
      { ...acme, _id: "org2", name: "Beta", slug: "beta", waiting: quiet },
    ];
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
    server.workspaces = [acme, { ...acme, _id: "org2", slug: "acme-2" }];
    render(<WorkspacesHome />);
    expect(screen.getByRole("link", { name: "Acme, acme" })).toBeVisible();
    expect(screen.getByRole("link", { name: "Acme, acme-2" })).toBeVisible();
  });

  it("shows that the list is on its way", () => {
    server.workspaces = undefined;
    render(<WorkspacesHome />);
    expect(screen.getByText("Loading workspaces")).toBeInTheDocument();
  });

  it("starts with the name of the first one when there is none", () => {
    server.workspaces = [];
    render(<WorkspacesHome />);
    expect(
      screen.getByRole("heading", { level: 1, name: "Welcome to Reflet" })
    ).toBeVisible();
    expect(
      screen.getByRole("textbox", { name: "Name of your product or team" })
    ).toBeVisible();
  });
});
