import { api } from "@reflet/backend/convex/_generated/api";
import type { PublicOrganization } from "@reflet/backend/convex/organizations/queries";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createStore, Provider } from "jotai";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PortalSource } from "@/features/portal/lib/portal-request";
import { PortalLayout } from "@/features/portal/shell/portal-layout";
import { aWorkspace } from "@/features/project/testing/workspace-fixture";
import { authDialogOpenAtom } from "@/store/auth";
import { answer, resetConvex, setAuth } from "@/testing/fake-convex";

vi.mock("convex/react", () => import("@/testing/fake-convex"));
vi.mock("@/features/portal-settings/hooks/use-previewed-org", () => ({
  usePreviewedOrg: (org: unknown) => org,
}));
vi.mock("@/features/portal/hooks/use-portal-pages", () => ({
  useTrackPages: () => undefined,
}));
vi.mock("@/features/portal/shell/portal-header", () => ({
  PortalHeader: () => <nav>Header</nav>,
}));
vi.mock("@/features/portal/shell/nav/team-return", () => ({
  TeamReturn: () => null,
}));

const { getBySlug } = api.organizations.queries;
const org = aWorkspace();

const renderLayout = (
  seed: PublicOrganization | null,
  source: PortalSource = { slug: "acme" }
) => {
  const store = createStore();
  const view = render(
    <Provider store={store}>
      <PortalLayout hasStatusPage={false} request={{ org: seed, source }}>
        <p>Ideas</p>
      </PortalLayout>
    </Provider>
  );
  return { ...view, store };
};

beforeEach(() => {
  resetConvex();
  setAuth({ isAuthenticated: false, isLoading: false });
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

  it("does not say not found before a member’s own answer is in", () => {
    renderLayout(null);
    expect(
      screen.queryByRole("heading", { name: "Workspace not found" })
    ).not.toBeInTheDocument();
    expect(screen.queryByText("Ideas")).not.toBeInTheDocument();
  });

  it("lets a signed-out member of a private portal sign in, and leaks no name", async () => {
    answer(getBySlug, null);
    const { store } = renderLayout(null);
    expect(
      screen.getByRole("heading", { level: 1, name: "Workspace not found" })
    ).toBeInTheDocument();
    expect(screen.queryByText("Acme")).not.toBeInTheDocument();
    expect(store.get(authDialogOpenAtom)).toBe(false);
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect(store.get(authDialogOpenAtom)).toBe(true);
  });

  it("offers no sign-in to someone already signed in", () => {
    answer(getBySlug, null);
    setAuth({ isAuthenticated: true, isLoading: false });
    renderLayout(null);
    expect(
      screen.getByRole("heading", { name: "Workspace not found" })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Sign in" })
    ).not.toBeInTheDocument();
  });

  it("says so when a domain belongs to no workspace", () => {
    answer(api.domains.queries.getByCustomDomain, null);
    renderLayout(null, { domain: "feedback.acme.example" });
    expect(
      screen.getByRole("heading", { name: "Site not found" })
    ).toBeInTheDocument();
  });

  it("sends a link made before a rename to the same page under the new slug", () => {
    const replace = vi.fn();
    vi.stubGlobal("location", {
      hash: "",
      hostname: "localhost",
      pathname: "/acme/roadmap",
      port: "3003",
      replace,
      search: "?sort=top",
    });
    answer(getBySlug, aWorkspace({ slug: "acme-labs" }));
    renderLayout(null);
    expect(replace).toHaveBeenCalledWith("/acme-labs/roadmap?sort=top");
    expect(
      screen.queryByRole("heading", { name: "Workspace not found" })
    ).not.toBeInTheDocument();
  });

  it("drops the Reflet line for a workspace that pays to", () => {
    const { unmount } = renderLayout(org);
    expect(screen.getByRole("contentinfo")).toBeInTheDocument();
    unmount();
    renderLayout(aWorkspace({ hideBranding: true }));
    expect(screen.queryByRole("contentinfo")).not.toBeInTheDocument();
  });
});
