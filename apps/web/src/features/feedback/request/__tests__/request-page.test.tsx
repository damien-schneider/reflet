import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import {
  act,
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import {
  openMenu,
  openRequest,
  replyField,
} from "@/features/feedback/request/__tests__/open-request";
import { RequestPage } from "@/features/feedback/request/request-page";
import { answerWorkspace } from "@/features/feedback/testing/answer-workspace";
import { detail, STAGES } from "@/features/feedback/testing/requests";
import { toId, toOrgId } from "@/lib/convex-helpers";
import { pageShortcutsAtom } from "@/store/page-shortcuts";
import { decisionEditsAtom, listVisitAtom } from "@/store/requests";
import {
  answer,
  answerPart,
  refuse,
  resetConvex,
  sentTo,
} from "@/testing/fake-convex";
import { pretendLayout } from "@/testing/fake-layout";
import { currentAddress, visit } from "@/testing/fake-navigation";

vi.mock("convex/react", () => import("@/testing/fake-convex"));
vi.mock("next/navigation", () => import("@/testing/fake-navigation"));
vi.mock("@/lib/auth-client", () => import("@/testing/fake-auth-client"));

beforeAll(pretendLayout);
beforeEach(() => {
  resetConvex();
  window.sessionStorage.clear();
  visit("/dashboard/acme/feedback/dark");
});
afterEach(() => {
  act(() => toast.dismiss());
});

describe("a request", () => {
  it("has its title as the name of the page and says who asked", () => {
    openRequest();
    expect(
      screen.getByRole("heading", { level: 1, name: "Dark theme for reports" })
    ).toBeVisible();
    expect(screen.getByText("Reports are blinding at night.")).toBeVisible();
    expect(
      screen.getByRole("complementary", { name: "Our answer" })
    ).toBeVisible();
  });

  it("says so when it is gone, with a way back", () => {
    answerWorkspace();
    answer(api.feedback.queries.resolveId, null);
    render(<RequestPage requestParam="nope" slug="acme" />);
    expect(screen.getByText("This request isn’t here")).toBeVisible();
    expect(
      screen.getByRole("link", { name: "See all requests" })
    ).toHaveAttribute("href", "/dashboard/acme");
  });

  it("does not show one of another workspace", () => {
    openRequest({ request: { organizationId: toOrgId("org-other") } });
    expect(screen.getByText("This request isn’t here")).toBeVisible();
  });

  it("does not tell whether a workspace exists", () => {
    answer(api.organizations.queries.getBySlug, null);
    render(<RequestPage requestParam="dark" slug="secret" />);
    expect(
      screen.getByRole("heading", { name: "You can’t open this workspace" })
    ).toBeVisible();
  });

  it("points to the one it was merged into and takes no more replies", () => {
    openRequest({
      request: {
        mergedInto: { _id: toId("feedback", "night"), title: "Night mode" },
      },
    });
    expect(screen.getByText(/Merged into Night mode/)).toBeVisible();
    expect(screen.getByRole("link", { name: "Open it" })).toHaveAttribute(
      "href",
      "/dashboard/acme/feedback/night"
    );
    expect(screen.queryByRole("textbox")).toBeNull();
  });
});

describe("the answer of the team", () => {
  it("is written down and kept when saving fails", async () => {
    openRequest();
    refuse(api.feedback.decision.save);
    await userEvent.click(
      screen.getByRole("button", { name: "Write down what you decided" })
    );
    const field = screen.getByRole("textbox", { name: "What we decided" });
    await userEvent.type(field, "Yes, in October.");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Couldn’t save. Your text is still here."
    );
    expect(field).toHaveValue("Yes, in October.");
    expect(sentTo(api.feedback.decision.save)).toEqual([
      { decision: "Yes, in October.", feedbackId: "dark" },
    ]);
  });

  it("keeps what was written when somebody looks at another page", async () => {
    openRequest();
    await userEvent.click(
      screen.getByRole("button", { name: "Write down what you decided" })
    );
    await userEvent.type(
      screen.getByRole("textbox", { name: "What we decided" }),
      "Yes, in October.{Escape}"
    );
    cleanup();

    const store = openRequest();
    const field = screen.getByRole("textbox", { name: "What we decided" });
    expect(field).toHaveValue("Yes, in October.");
    expect(field).not.toHaveFocus();
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(
      screen.getByRole("button", { name: "Write down what you decided" })
    ).toHaveFocus();
    expect(store.get(decisionEditsAtom)).toEqual({});
  });

  it("gives the focus back when the editor closes", async () => {
    openRequest();
    const write = { name: "Write down what you decided" };
    await userEvent.click(screen.getByRole("button", write));
    await userEvent.keyboard("{Escape}");
    expect(screen.getByRole("button", write)).toHaveFocus();
  });

  it("leads to the release it shipped in", () => {
    openRequest({
      request: {
        release: {
          _id: toId("releases", "r1"),
          publishedAt: 1,
          title: "January",
          version: "4.1",
        },
        organizationStatus: STAGES.find(
          ({ semanticStatus }) => semanticStatus === "completed"
        ),
      },
    });
    expect(
      screen.getByRole("link", { name: "Shipped in 4.1" })
    ).toHaveAttribute("href", "/dashboard/acme/changelog/r1/edit");
  });

  it("says who hears about it", () => {
    openRequest();
    expect(
      screen.getByText("Ada gets a notification when you change the stage.")
    ).toBeVisible();
  });
});

describe("the menu of a request", () => {
  it("moves it to the trash and goes back to the list", async () => {
    openRequest();
    const menu = await openMenu();
    await userEvent.click(
      menu.getByRole("menuitem", { name: "Move to the trash" })
    );
    expect(sentTo(api.feedback.actions.remove)).toEqual([{ id: "dark" }]);
    await waitFor(() => expect(currentAddress()).toBe("/dashboard/acme"));
    expect(
      await screen.findByRole("button", { name: "Undo" })
    ).toBeInTheDocument();
  });

  it("moves nobody who went on while it was moved to the trash", async () => {
    let finish = () => {
      // Replaced by the request below.
    };
    answer(
      api.feedback.actions.remove,
      () =>
        new Promise((resolve) => {
          finish = () => resolve(true);
        })
    );
    openRequest();
    const menu = await openMenu();
    await userEvent.click(
      menu.getByRole("menuitem", { name: "Move to the trash" })
    );
    visit("/dashboard/acme/feedback/night");
    cleanup();
    await act(async () => finish());
    expect(currentAddress()).toBe("/dashboard/acme/feedback/night");
  });

  it("pins it, or takes the pin off", async () => {
    openRequest({ request: { isPinned: true } });
    const menu = await openMenu();
    await userEvent.click(menu.getByRole("menuitem", { name: "Unpin" }));
    expect(sentTo(api.feedback.actions.togglePin)).toHaveLength(1);
  });

  it("offers GitHub only with a repository, and only once", async () => {
    openRequest();
    expect((await openMenu()).queryByText("Send to GitHub")).toBeNull();
    answerPart(api.integrations.github.queries.getConnectionStatus, {
      hasRepository: true,
    });
    expect(await screen.findByText("Send to GitHub")).toBeVisible();
    answer(api.feedback.queries.get, detail({ githubIssueNumber: 7 }));
    await waitFor(() =>
      expect(screen.queryByText("Send to GitHub")).toBeNull()
    );
  });
});

describe("a request for a member", () => {
  it("can be answered, not merged, pinned or deleted", async () => {
    openRequest({ request: { canChange: false }, role: "member" });
    expect(replyField()).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "Merge a duplicate" })
    ).toBeNull();
    const menu = await openMenu();
    expect(menu.getByRole("menuitem", { name: "Follow" })).toBeVisible();
    expect(menu.queryByText("Pin to the top")).toBeNull();
    expect(menu.queryByText("Move to the trash")).toBeNull();
    expect(menu.queryByText("Edit")).toBeNull();
  });

  it("can be changed and taken back when it is their own", async () => {
    openRequest({ role: "member" });
    const menu = await openMenu();
    expect(menu.getByRole("menuitem", { name: "Edit" })).toBeVisible();
    expect(
      menu.getByRole("menuitem", { name: "Move to the trash" })
    ).toBeVisible();
  });
});

describe("editing a request", () => {
  const UPDATE = api.feedback.mutations.update;
  const openEditor = async () => {
    openRequest();
    await userEvent.keyboard("e");
    return await screen.findByRole("textbox", {
      name: "What do people need?",
    });
  };

  it("writes on from the end of the title, with a way back", async () => {
    await openEditor();
    await userEvent.keyboard(" and emails{Enter}");
    expect(await screen.findByText("Title changed")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 1, name: "Dark theme for reports" })
    ).toHaveFocus();
    await userEvent.click(screen.getByRole("button", { name: "Undo" }));
    expect(sentTo(UPDATE)).toEqual([
      { id: "dark", title: "Dark theme for reports and emails" },
      { id: "dark", title: "Dark theme for reports" },
    ]);
  });

  it("waits with what was changed until somebody comes back", async () => {
    await openEditor();
    await userEvent.keyboard(" and emails");
    cleanup();

    openRequest();
    const title = screen.getByRole("textbox", {
      name: "What do people need?",
    });
    expect(title).toHaveValue("Dark theme for reports and emails");
    expect(title).not.toHaveFocus();
    const form = within(screen.getByRole("form", { name: "Edit the request" }));
    await userEvent.click(form.getByRole("button", { name: "Cancel" }));
    expect(
      screen.getByRole("heading", { level: 1, name: "Dark theme for reports" })
    ).toHaveFocus();
    expect(sentTo(UPDATE)).toEqual([]);
  });

  it("needs a title that fits", async () => {
    const title = await openEditor();
    await userEvent.clear(title);
    await userEvent.keyboard("{Enter}");
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Say in a few words what people need."
    );
    expect(sentTo(UPDATE)).toEqual([]);
  });
});

describe("a request with the keyboard", () => {
  it("lists the next one only for somebody who came from the list", () => {
    const store = openRequest();
    const keys = () =>
      store
        .get(pageShortcutsAtom)
        .flatMap(({ shortcuts }) => shortcuts.map(({ label }) => label));
    expect(keys()).toContain("Edit the request");
    expect(keys()).not.toContain("Next and previous");
    act(() =>
      store.set(listVisitAtom, {
        href: "/dashboard/acme",
        openedId: null,
        order: [toId("feedback", "dark"), toId("feedback", "night")],
      })
    );
    expect(keys()).toContain("Next and previous");
  });

  it.each([
    ["of this workspace", "/dashboard/acme?q=slack", "/dashboard/acme?q=slack"],
    ["of another one", "/dashboard/halcyon?q=slack", "/dashboard/acme"],
  ])("goes back with Escape after the list %s", async (_case, left, back) => {
    const store = openRequest();
    act(() =>
      store.set(listVisitAtom, { href: left, openedId: null, order: [] })
    );
    expect(screen.getByRole("link", { name: "All requests" })).toHaveAttribute(
      "href",
      back
    );
    await userEvent.keyboard("{Escape}");
    expect(currentAddress()).toBe(back);
  });

  it("starts a reply with R and an edit with E", async () => {
    openRequest();
    await userEvent.keyboard("r");
    expect(replyField()).toHaveFocus();
    await userEvent.tab();
    act(() => {
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
    });
    await userEvent.keyboard("e");
    expect(
      await screen.findByRole("textbox", { name: "What do people need?" })
    ).toHaveValue("Dark theme for reports");
  });
});
