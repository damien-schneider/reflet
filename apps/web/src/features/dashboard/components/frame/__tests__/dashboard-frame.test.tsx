import { AppShell } from "@ctrl-ui/react/ui/app-shell";
import { api } from "@reflet/backend/convex/_generated/api";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createStore, Provider } from "jotai";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("convex/react", () => import("@/testing/fake-convex"));
vi.mock("next/navigation", () => import("@/testing/fake-navigation"));
vi.mock("@/features/dashboard/components/frame/frame-overlays", () => ({
  FrameOverlays: () => null,
}));

import { TopBar } from "@/components/page/top-bar";
import { DashboardFrame } from "@/features/dashboard/components/frame/dashboard-frame";
import { announceDeparture } from "@/lib/departure";
import { commandPaletteOpenAtom } from "@/store/dashboard-atoms";
import { answer, answerPart, resetConvex } from "@/testing/fake-convex";
import { pretendLayout } from "@/testing/fake-layout";
import { redirect, visit } from "@/testing/fake-navigation";

const { first_visit, queries, waiting } = api.organizations;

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
} as const;

interface Standing {
  role?: "member";
  setup?: "checklist";
}

const openAt = (
  pathname: string,
  org: Standing = {},
  store = createStore()
) => {
  visit(pathname, { orgSlug: "acme" });
  const workspace = { ...acme, ...org };
  answerPart(queries.getBySlug, workspace);
  answerPart(queries.list, [workspace]);
  return render(
    <Provider store={store}>
      <AppShell open={false}>
        <DashboardFrame>
          <p>The page</p>
        </DashboardFrame>
      </AppShell>
    </Provider>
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
  pretendLayout();
  resetConvex();
  answerPart(api.auth.queries.getCurrentUser, {
    _id: "user1",
    email: "maya@acme.test",
  });
  answer(api.notifications.queries.getUnreadCount, 0);
  answerPart(waiting.get, {
    changelog: { drafts: 1, scheduled: 0 },
    feedback: { firstAnswer: 0, pendingReview: 0 },
    inbox: { waiting: 3 },
    roadmap: { inReview: 0 },
    surveys: { responsesThisWeek: 0 },
  });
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
    for (const name of ["Feedback", "Surveys", "Status"]) {
      expect(inRail(name)).toBeVisible();
    }
  });

  it("leads back to Getting started while it is open", () => {
    answer(first_visit.getSetup, {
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
    });
    openAt("/dashboard/acme", { setup: "checklist" });
    const start = screen.getByRole("link", { name: "Getting started" });
    expect(start).toHaveAttribute("href", "/dashboard/acme/start");
    expect(start).toHaveAccessibleDescription("2 of 7 done");
  });

  it("says so when a workspace is not yours", () => {
    openAt("/dashboard/acme");
    expect(screen.queryByText("You can’t open this workspace")).toBeNull();
    answer(queries.getBySlug, null);
    visit("/dashboard/other", { orgSlug: "other" });
    expect(
      screen.getByRole("heading", { name: "You can’t open this workspace" })
    ).toBeVisible();
    expect(screen.queryByText("The page")).toBeNull();
  });
});

describe("a new page", () => {
  it("names the tab after the page and the workspace", () => {
    openAt("/dashboard/acme/inbox");
    expect(document.title).toBe("Inbox · Acme | Reflet");
    visit("/dashboard/acme/roadmap/milestones", { orgSlug: "acme" });
    expect(document.title).toBe("Milestones · Acme | Reflet");
  });

  it("leaves the tab to a page about one thing, which has one title too", () => {
    visit("/dashboard/acme/feedback/r1", { orgSlug: "acme" });
    answerPart(queries.getBySlug, acme);
    answerPart(queries.list, [acme]);
    render(
      <AppShell open={false}>
        <DashboardFrame>
          <TopBar crumbs={[{ label: "Dark mode" }]} tabName="Dark mode" />
        </DashboardFrame>
      </AppShell>
    );
    expect(document.title).toBe("Dark mode | Reflet");
    expect(document.head.querySelectorAll("title")).toHaveLength(1);
  });

  it("takes the focus that left with the link", async () => {
    openAt("/dashboard/acme/surveys");
    const user = userEvent.setup();
    const pressed = document.createElement("a");
    pressed.href = "#survey";
    screen.getByText("The page").append(pressed);
    pressed.focus();
    pressed.remove();
    visit("/dashboard/acme/surveys/s1", { orgSlug: "acme" });
    expect(screen.getByRole("main")).toHaveFocus();

    await user.tab();
    const focused = document.activeElement;
    expect(focused).not.toBe(document.body);
    visit("/dashboard/acme/roadmap", { orgSlug: "acme" });
    expect(focused).toHaveFocus();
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

  it("opens the search once the menu is gone, so the field keeps the focus", async () => {
    onPhone(true);
    const user = userEvent.setup();
    const store = createStore();
    const menu = () => screen.queryByRole("dialog", { name: "Navigation" });
    const wasMenuThere = vi.fn();
    store.sub(commandPaletteOpenAtom, () => wasMenuThere(menu() !== null));
    openAt("/dashboard/acme/inbox", {}, store);

    await user.click(screen.getByRole("button", { name: "Menu" }));
    await user.click(await screen.findByRole("button", { name: "Search" }));

    await waitFor(() => expect(wasMenuThere).toHaveBeenCalledWith(false));
    expect(wasMenuThere).toHaveBeenCalledOnce();
    expect(store.get(commandPaletteOpenAtom)).toBe(true);
  });
});

describe("a workspace that got another address", () => {
  const open = () =>
    render(
      <AppShell open={false}>
        <DashboardFrame>
          <p>The page</p>
        </DashboardFrame>
      </AppShell>
    );

  beforeEach(() => {
    // React reports the redirect of the test as an error.
    vi.spyOn(console, "error").mockReturnValue();
    visit("/dashboard/acme-old/inbox?q=dark", { orgSlug: "acme-old" });
    answerPart(queries.getBySlug, acme);
    answerPart(queries.list, [acme]);
  });
  afterEach(() => {
    vi.mocked(console.error).mockRestore();
  });

  it("moves an old link to it, search and all", () => {
    expect(open).toThrow("Redirected");
    expect(redirect).toHaveBeenCalledWith(
      "/dashboard/acme/inbox?q=dark",
      "replace"
    );
  });

  it("opens the page somebody chose a moment before", () => {
    announceDeparture("/dashboard/acme-old/roadmap?stage=next");
    expect(open).toThrow("Redirected");
    expect(redirect).toHaveBeenCalledWith(
      "/dashboard/acme/roadmap?stage=next",
      "push"
    );
  });

  it("leaves somebody alone who is on the way out of it", () => {
    announceDeparture("/dashboard/account");
    open();
    expect(redirect).not.toHaveBeenCalled();
  });
});
