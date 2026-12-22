import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PortalLayout } from "@/features/portal/shell/portal-layout";

const world = vi.hoisted(() => ({
  isAuthenticated: false,
  org: undefined as unknown,
  replace: vi.fn(),
  signIn: vi.fn(),
}));

vi.mock("@reflet/backend/convex/_generated/api", () => ({
  api: {
    domains: { queries: { getByCustomDomain: "org" } },
    organizations: { queries: { getBySlug: "org" } },
    status: { monitors: { getAggregateStatus: "status" } },
  },
}));

vi.mock("convex/react", () => ({
  useConvexAuth: () => ({
    isAuthenticated: world.isAuthenticated,
    isLoading: false,
  }),
  useQuery: (name: string, args: unknown) =>
    name === "org" && args !== "skip" ? world.org : undefined,
}));

vi.mock("jotai", async (original) => ({
  ...(await original<object>()),
  useSetAtom: () => world.signIn,
}));

vi.mock("@/features/portal-settings/hooks/use-previewed-org", () => ({
  usePreviewedOrg: (org: unknown) => org,
}));
vi.mock("@/features/portal/hooks/use-finish-action", () => ({
  useFinishAction: () => undefined,
}));
vi.mock("@/features/portal/hooks/use-portal-pages", () => ({
  useTrackPages: () => undefined,
}));
vi.mock("@/features/portal/shell/nav/use-portal-viewer", () => ({
  usePortalViewer: () => ({ kind: "visitor" }),
}));
vi.mock("@/features/portal/shell/portal-header", () => ({
  PortalHeader: () => <nav>Header</nav>,
}));
vi.mock("@/features/portal/shell/nav/team-return", () => ({
  TeamReturn: () => null,
}));

const org = {
  _id: "org_1",
  hideBranding: false,
  isPublic: true,
  name: "Acme",
  portal: { corners: 14, cover: "none", font: "instrument_sans", spacing: 12 },
  slug: "acme",
};

const renderLayout = (
  seed: unknown = null,
  source: { domain: string } | { slug: string } = { slug: "acme" }
) =>
  render(
    <PortalLayout hasStatusPage={false} request={{ org: seed as null, source }}>
      <p>Ideas</p>
    </PortalLayout>
  );

beforeEach(() => {
  world.isAuthenticated = false;
  world.org = undefined;
  world.replace.mockReset();
  world.signIn.mockReset();
});

afterEach(() => vi.unstubAllGlobals());

describe("the layout of a portal", () => {
  it("shows what the server read, before the browser asked", () => {
    renderLayout(org);
    expect(screen.getByText("Ideas")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Skip to the page" })
    ).toHaveAttribute("href", "#content");
  });

  it("does not say not found before a member's own answer is in", () => {
    renderLayout(null);
    expect(
      screen.queryByRole("heading", { name: "Workspace not found" })
    ).not.toBeInTheDocument();
    expect(screen.queryByText("Ideas")).not.toBeInTheDocument();
  });

  it("lets a signed-out member of a private portal sign in, and leaks no name", async () => {
    world.org = null;
    renderLayout(null);
    expect(
      screen.getByRole("heading", { level: 1, name: "Workspace not found" })
    ).toBeInTheDocument();
    expect(screen.queryByText("Acme")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect(world.signIn).toHaveBeenCalledTimes(1);
  });

  it("offers no sign-in to someone already signed in", () => {
    world.org = null;
    world.isAuthenticated = true;
    renderLayout(null);
    expect(
      screen.getByRole("heading", { name: "Workspace not found" })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Sign in" })
    ).not.toBeInTheDocument();
  });

  it("says so when a domain belongs to no workspace", () => {
    world.org = null;
    renderLayout(null, { domain: "feedback.acme.example" });
    expect(
      screen.getByRole("heading", { name: "Site not found" })
    ).toBeInTheDocument();
  });

  it("sends a link made before a rename to the same page under the new slug", () => {
    vi.stubGlobal("location", {
      hash: "",
      hostname: "localhost",
      pathname: "/acme/roadmap",
      port: "3003",
      replace: world.replace,
      search: "?sort=top",
    });
    world.org = { ...org, slug: "acme-labs" };
    renderLayout(null);
    expect(world.replace).toHaveBeenCalledWith("/acme-labs/roadmap?sort=top");
    expect(
      screen.queryByRole("heading", { name: "Workspace not found" })
    ).not.toBeInTheDocument();
  });

  it("drops the Reflet line for a workspace that pays to", () => {
    const { unmount } = renderLayout(org);
    expect(screen.getByRole("contentinfo")).toBeInTheDocument();
    unmount();
    renderLayout({ ...org, hideBranding: true });
    expect(screen.queryByRole("contentinfo")).not.toBeInTheDocument();
  });
});
