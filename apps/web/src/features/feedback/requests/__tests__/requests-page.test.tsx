import { Toaster, toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createStore, Provider } from "jotai";
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { RequestsPage } from "@/features/feedback/requests/requests-page";
import { answerWorkspace } from "@/features/feedback/testing/answer-workspace";
import { teammate } from "@/features/feedback/testing/people";
import { row, stage } from "@/features/feedback/testing/requests";
import type { RequestRow } from "@/features/feedback/workspace/types";
import { toId } from "@/lib/convex-helpers";
import { listVisitAtom } from "@/store/requests";
import { answer, resetConvex, sentTo } from "@/testing/fake-convex";
import { pretendLayout } from "@/testing/fake-layout";
import { currentAddress, visit } from "@/testing/fake-navigation";

vi.mock("convex/react", () => import("@/testing/fake-convex"));
vi.mock("next/navigation", () => import("@/testing/fake-navigation"));
vi.mock("@/lib/auth-client", () => import("@/testing/fake-auth-client"));

const MOVE = api.feedback.roadmap_moves.moveOnRoadmap;
const PLANNED = stage("planned", "Planned");

const DARK = row("dark", { assigneeId: "user-me" });
const EXPORT = row("export", {
  author: teammate(),
  isWaiting: false,
  organizationStatus: PLANNED,
  organizationStatusId: PLANNED._id,
  status: "planned",
  title: "Export to Notion",
});
const SHIPPED = row("sso", {
  isWaiting: false,
  organizationStatus: stage("completed", "Shipped"),
  status: "completed",
  title: "Single sign-on",
});

const showRequests = (
  requests: RequestRow[] = [DARK, EXPORT, SHIPPED],
  role: "member" | "owner" = "owner",
  store = createStore()
) => {
  answerWorkspace({ role });
  answer(api.feedback.list.listByOrganization, requests);
  answer(api.feedback.requests.summary, {
    isPartial: false,
    open: 2,
    pairs: 0,
    people: 6,
    toReview: 0,
    waiting: 1,
  });
  return render(
    <Provider store={store}>
      <RequestsPage slug="acme" />
      <Toaster />
    </Provider>
  );
};

const group = (name: string) => within(screen.getByRole("list", { name }));
const linkTo = (name: string) => screen.queryByRole("link", { name });

beforeAll(pretendLayout);

beforeEach(() => {
  resetConvex();
  visit("/dashboard/acme");
});

afterEach(() => {
  act(() => toast.dismiss());
});

describe("all requests", () => {
  it("groups them by where the team left them, shipped ones folded", async () => {
    showRequests();
    expect(
      screen.getByRole("heading", { level: 1, name: "All requests" })
    ).toBeVisible();
    expect(
      group("Waiting for a first answer").getByRole("link", {
        name: "Dark theme for reports",
      })
    ).toHaveAttribute("href", "/dashboard/acme/feedback/dark");
    expect(
      group("Planned and in progress").getByRole("link", {
        name: "Export to Notion",
      })
    ).toBeVisible();
    expect(linkTo("Single sign-on")).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: /^Shipped/ }));
    expect(linkTo("Single sign-on")).toBeVisible();
  });

  it("takes the focus back to the request somebody comes from, once", () => {
    const store = createStore();
    store.set(listVisitAtom, {
      href: "/dashboard/acme",
      openedId: EXPORT._id,
      order: [DARK._id, EXPORT._id],
    });
    const list = showRequests(undefined, "owner", store);
    expect(linkTo("Export to Notion")).toHaveFocus();
    expect(store.get(listVisitAtom)).toEqual({
      href: "/dashboard/acme",
      openedId: null,
      order: [DARK._id, EXPORT._id],
    });

    list.unmount();
    showRequests(undefined, "owner", store);
    expect(linkTo("Export to Notion")).not.toHaveFocus();
  });

  it("is where somebody comes from again, and not the roadmap", () => {
    const store = createStore();
    store.set(listVisitAtom, {
      board: {
        href: "/dashboard/acme/roadmap",
        openedId: EXPORT._id,
        order: [EXPORT._id],
        seenIds: [EXPORT._id],
        tops: {},
      },
      href: "/dashboard/acme?q=dark",
      openedId: null,
      order: [DARK._id],
    });
    showRequests(undefined, "owner", store);
    expect(linkTo("Export to Notion")).not.toHaveFocus();
    expect(store.get(listVisitAtom).board).toBeUndefined();
  });

  it("keeps the filters in the address, as pills to take off", async () => {
    visit(`/dashboard/acme?status=${PLANNED._id}`);
    showRequests();
    expect(linkTo("Dark theme for reports")).toBeNull();
    expect(linkTo("Export to Notion")).toBeVisible();
    await userEvent.click(
      screen.getByRole("button", { name: /Remove .*Planned/ })
    );
    expect(linkTo("Dark theme for reports")).toBeVisible();
    expect(currentAddress()).toBe("/dashboard/acme");
  });

  it("offers a way out when nothing matches", async () => {
    showRequests();
    await userEvent.type(
      screen.getByRole("searchbox", { name: "Search requests" }),
      "zebra"
    );
    expect(await screen.findByText("Nothing about “zebra”")).toBeVisible();
    expect(screen.getByText("No request matches")).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("button", { name: "Show all requests" })
    );
    expect(linkTo("Dark theme for reports")).toBeVisible();
  });

  it("starts with three ways to get a first request", () => {
    showRequests([]);
    expect(screen.getByText("No requests yet")).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Add one you heard this week" })
    ).toBeVisible();
    expect(
      screen.getByRole("link", { name: "Put the widget in your app" })
    ).toHaveAttribute("href", "/dashboard/acme/in-app");
  });
});

describe("the list with the keyboard", () => {
  it("walks the rows with J and K and stays at the ends", async () => {
    showRequests();
    await userEvent.keyboard("j");
    expect(linkTo("Dark theme for reports")).toHaveFocus();
    await userEvent.keyboard("jj");
    expect(linkTo("Export to Notion")).toHaveFocus();
    await userEvent.keyboard("kkk");
    expect(linkTo("Dark theme for reports")).toHaveFocus();
  });

  it("opens the stage of the row with S and moves it, with a way back", async () => {
    showRequests();
    const undo = {
      feedbackId: DARK._id,
      organizationStatusId: toId("organizationStatuses", "stage-open"),
    };
    answer(MOVE, {
      moved: true,
      notifies: { name: "Ada Okafor" },
      undo,
    });
    await userEvent.keyboard("js");
    await userEvent.click(
      await screen.findByRole("option", { name: /In progress/ })
    );
    expect(sentTo(MOVE)).toEqual([
      { feedbackId: "dark", organizationStatusId: "stage-in_progress" },
    ]);
    expect(
      await screen.findByText(
        "Moved to In progress. Ada Okafor gets a notification."
      )
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Undo" }));
    await waitFor(() => expect(sentTo(MOVE).at(-1)).toEqual(undo));
  });

  it("selects with X and clears with Escape", async () => {
    showRequests();
    await userEvent.keyboard("jx");
    const bar = await screen.findByRole("region", {
      name: "Selected requests",
    });
    expect(within(bar).getByText("1 selected")).toBeVisible();
    await userEvent.keyboard("{Escape}");
    expect(
      screen.queryByRole("region", { name: "Selected requests" })
    ).toBeNull();
  });
});

const select = async (first: string, second?: string) => {
  const choose = (title: string) =>
    userEvent.click(screen.getByRole("checkbox", { name: `Select ${title}` }));
  await choose(first);
  if (second) {
    await choose(second);
  }
  return within(screen.getByRole("region", { name: "Selected requests" }));
};

describe("many requests at once", () => {
  it("moves all of them and says how many", async () => {
    showRequests();
    answer(MOVE, { moved: true, notifies: null, undo: null });
    const bar = await select("Dark theme for reports", "Export to Notion");
    await userEvent.click(bar.getByRole("button", { name: "Stage" }));
    await userEvent.click(
      await screen.findByRole("option", { name: /Shipped/ })
    );
    expect(sentTo(MOVE)).toHaveLength(2);
    expect(
      await screen.findByText("2 requests moved to Shipped")
    ).toBeInTheDocument();
  });

  it("opens the stage of all of them with S", async () => {
    showRequests();
    answer(MOVE, { moved: true, notifies: null, undo: null });
    await userEvent.keyboard("jxjx");
    await userEvent.keyboard("s");
    await userEvent.click(
      await screen.findByRole("option", { name: /In progress/ })
    );
    expect(sentTo(MOVE).map(({ feedbackId }) => feedbackId)).toEqual([
      "dark",
      "export",
    ]);
    expect(
      await screen.findByText("2 requests moved to In progress")
    ).toBeInTheDocument();
  });

  it("gives all of them to the owner chosen with A", async () => {
    showRequests();
    await userEvent.keyboard("jxjx");
    await userEvent.keyboard("a");
    await userEvent.click(
      await screen.findByRole("option", { name: /Theo Martin/ })
    );
    expect(sentTo(api.feedback.triage_actions.assign)).toEqual([
      { assigneeId: "user-2", feedbackId: "dark" },
      { assigneeId: "user-2", feedbackId: "export" },
    ]);
  });

  it("leads back to the last one when the selection is cleared", async () => {
    showRequests();
    const bar = await select("Dark theme for reports", "Export to Notion");
    await userEvent.click(
      bar.getByRole("button", { name: "Clear the selection" })
    );
    expect(
      screen.getByRole("link", { name: "Export to Notion" })
    ).toHaveFocus();
  });

  it("compares exactly two", async () => {
    showRequests();
    const bar = await select("Dark theme for reports", "Export to Notion");
    await userEvent.click(
      bar.getByRole("button", { name: "More for the selection" })
    );
    await userEvent.click(
      await screen.findByRole("menuitem", { name: "Compare these two" })
    );
    expect(currentAddress()).toContain("/dashboard/acme/feedback/duplicates");
  });

  it("offers the way back for those that went when one of them fails", async () => {
    showRequests();
    answer(api.feedback.actions.remove, ({ id }) => {
      if (id === EXPORT._id) {
        throw new Error("offline");
      }
      return true;
    });
    const bar = await select("Dark theme for reports", "Export to Notion");
    await userEvent.click(
      bar.getByRole("button", { name: "More for the selection" })
    );
    await userEvent.click(
      await screen.findByRole("menuitem", { name: "Move to the trash" })
    );
    expect(
      (
        await screen.findAllByText(
          "Couldn’t move all of them to the trash. Try again."
        )
      ).length
    ).toBeGreaterThan(0);
    expect(
      screen.getByText("Moved to the trash for 30 days")
    ).toBeInTheDocument();
  });

  it("puts them in the trash without a question", async () => {
    showRequests();
    const bar = await select("Dark theme for reports");
    await userEvent.click(
      bar.getByRole("button", { name: "More for the selection" })
    );
    await userEvent.click(
      await screen.findByRole("menuitem", { name: "Move to the trash" })
    );
    expect(sentTo(api.feedback.actions.remove)).toEqual([{ id: "dark" }]);
    expect(
      await screen.findByRole("button", { name: "Undo" })
    ).toBeInTheDocument();
  });
});

describe("the list for a member", () => {
  it("can change the stage, not the owner, the tags or the trash", async () => {
    showRequests([DARK, EXPORT], "member");
    const bar = await select("Dark theme for reports");
    expect(bar.getByRole("button", { name: "Stage" })).toBeVisible();
    expect(bar.queryByRole("button", { name: "Owner" })).toBeNull();
    expect(bar.queryByRole("button", { name: "Tags" })).toBeNull();
    expect(
      bar.queryByRole("button", { name: "More for the selection" })
    ).toBeNull();
  });
});
