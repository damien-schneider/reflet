import { AppShell } from "@ctrl-ui/react/ui/app-shell";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { getFunctionName as GetFunctionName } from "convex/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const server = vi.hoisted(() => ({ answers: {} as Record<string, unknown> }));
const place = vi.hoisted(() => ({ pathname: "/dashboard/acme/inbox" }));

vi.mock("convex/react", async () => {
  const { getFunctionName } = await import("convex/server");
  type Reference = Parameters<typeof GetFunctionName>[0];
  return {
    useConvex: () => ({}),
    useMutation: () => vi.fn(),
    useQuery: (reference: Reference, args: unknown) =>
      args === "skip" ? undefined : server.answers[getFunctionName(reference)],
  };
});
vi.mock("next/navigation", () => ({
  RedirectType: { replace: "replace" },
  redirect: vi.fn(),
  useParams: () => ({ orgSlug: place.pathname.split("/")[2] }),
  usePathname: () => place.pathname,
  useRouter: () => ({ push: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@/features/dashboard/components/frame/frame-overlays", () => ({
  FrameOverlays: () => null,
}));

import { DashboardFrame } from "@/features/dashboard/components/frame/dashboard-frame";

const acme = {
  _id: "org1",
  isPublic: true,
  memberCount: 2,
  name: "Acme",
  role: "owner",
  setup: null,
  slug: "acme",
  subscriptionTier: "pro",
  waiting: null,
};

const openAt = (pathname: string, org: object = {}) => {
  place.pathname = pathname;
  const workspace = { ...acme, ...org };
  Object.assign(server.answers, {
    "organizations/queries:getBySlug": workspace,
    "organizations/queries:list": [workspace],
  });
  return render(
    <AppShell open={false}>
      <DashboardFrame>
        <p>The page</p>
      </DashboardFrame>
    </AppShell>
  );
};

const onPhone = (isPhone: boolean) =>
  vi.stubGlobal(
    "matchMedia",
    vi.fn((media: string) => ({
      addEventListener: vi.fn(),
      matches: isPhone && media.includes("width"),
      media,
      removeEventListener: vi.fn(),
    }))
  );

beforeEach(() => {
  onPhone(false);
  Element.prototype.checkVisibility = () => true;
  vi.stubGlobal(
    "ResizeObserver",
    class {
      disconnect = vi.fn();
      observe = vi.fn();
      unobserve = vi.fn();
    }
  );
  server.answers = {
    "auth/queries:getCurrentUser": { _id: "user1", email: "maya@acme.test" },
    "notifications/queries:getUnreadCount": 0,
    "organizations/waiting:get": {
      changelog: { drafts: 1, scheduled: 0 },
      feedback: { firstAnswer: 0, pendingReview: 0 },
      inbox: { waiting: 3 },
      roadmap: { inReview: 0 },
      surveys: { responsesThisWeek: 0 },
    },
  };
});
afterEach(() => {
  vi.unstubAllGlobals();
});

/** The bar of a phone is only hidden by CSS, which jsdom does not read. */
const inRail = (name: string) => screen.getAllByRole("link", { name })[0];

const NAMES = [
  "Inbox",
  "Feedback",
  "Surveys",
  "Roadmap",
  "Changelog",
  "Status",
  "Developers",
  "Settings",
];

describe("the rail", () => {
  it("names every section, marks the open one and says what waits", () => {
    openAt("/dashboard/acme/inbox");
    for (const name of NAMES) {
      expect(inRail(name)).toBeVisible();
    }
    const inbox = inRail("Inbox");
    expect(inbox).toHaveAttribute("aria-current", "page");
    expect(inbox).toHaveAccessibleDescription("3 waiting");
    expect(inRail("Feedback")).not.toHaveAttribute("aria-current");
    expect(screen.getByText("The page")).toBeVisible();
  });

  it("shows members only what they can open", () => {
    openAt("/dashboard/acme", { role: "member" });
    expect(screen.queryByRole("link", { name: "Inbox" })).toBeNull();
    expect(inRail("Feedback")).toBeVisible();
  });

  it("leads back to Getting started while it is open", () => {
    server.answers["organizations/first_visit:getSetup"] = {
      showChecklist: true,
      showWelcome: false,
      steps: {
        firstRelease: null,
        firstRequest: null,
        hasInvited: true,
        hasLogo: false,
        isPublic: false,
        widgetSeen: false,
      },
    };
    openAt("/dashboard/acme", { setup: "checklist" });
    const start = screen.getByRole("link", { name: "Getting started" });
    expect(start).toHaveAttribute("href", "/dashboard/acme/start");
    expect(start).toHaveAccessibleDescription("2 of 7 done");
  });

  it("says so when a workspace is not yours", () => {
    openAt("/dashboard/acme");
    expect(screen.queryByText("You can’t open this workspace")).toBeNull();
    place.pathname = "/dashboard/other";
    server.answers["organizations/queries:getBySlug"] = null;
    render(
      <AppShell open={false}>
        <DashboardFrame>
          <p>Somebody else’s page</p>
        </DashboardFrame>
      </AppShell>
    );
    expect(
      screen.getByRole("heading", { name: "You can’t open this workspace" })
    ).toBeVisible();
    expect(screen.queryByText("Somebody else’s page")).toBeNull();
  });
});

describe("on a phone", () => {
  it("keeps four sections at the thumb and the rest behind Menu", async () => {
    onPhone(true);
    const user = userEvent.setup();
    openAt("/dashboard/acme/inbox");
    const bar = screen.getByRole("navigation", { name: "Sections" });
    expect(
      within(bar)
        .getAllByRole("link")
        .map((link) => link.textContent)
    ).toEqual([
      "Inbox, 3 waiting",
      "Feedback",
      "Roadmap",
      "Changelog, 1 draft",
    ]);

    await user.click(within(bar).getByRole("button", { name: "Menu" }));
    const sheet = await screen.findByRole("dialog", { name: "Navigation" });
    for (const name of NAMES) {
      expect(
        within(sheet).getByRole("link", { name: new RegExp(`^${name}`) })
      ).toBeVisible();
    }
    expect(within(sheet).getByRole("button", { name: "Search" })).toBeVisible();
  });
});
