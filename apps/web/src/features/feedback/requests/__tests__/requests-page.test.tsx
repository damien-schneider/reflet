import { Toaster, toast } from "@ctrl-ui/react/ui/toast";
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
import { pretendLayout } from "@/features/feedback/testing/fakes/layout";
import {
  currentAddress,
  visit,
} from "@/features/feedback/testing/fakes/navigation";
import {
  answerMutation,
  answerQuery,
  resetServer,
  sentTo,
} from "@/features/feedback/testing/fakes/server";
import { answerWorkspace } from "@/features/feedback/testing/fakes/workspace-server";
import { teammate } from "@/features/feedback/testing/people";
import { row, stage } from "@/features/feedback/testing/requests";
import type { RequestRow } from "@/features/feedback/workspace/types";

vi.mock(
  "convex/react",
  async () =>
    (await import("@/features/feedback/testing/fakes/server")).convexReact
);
vi.mock(
  "next/navigation",
  async () =>
    (await import("@/features/feedback/testing/fakes/navigation"))
      .nextNavigation
);
vi.mock("@/lib/auth-client", () => ({
  authClient: { useSession: () => ({ data: { user: { id: "user-me" } } }) },
}));

const MOVE = "feedback/roadmap_moves:moveOnRoadmap";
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
  role: "member" | "owner" = "owner"
) => {
  answerWorkspace({ role });
  answerQuery("feedback/list:listByOrganization", () => requests);
  answerQuery("feedback/requests:summary", () => ({
    isPartial: false,
    open: 2,
    pairs: 0,
    people: 6,
    toReview: 0,
    waiting: 1,
  }));
  render(
    <Provider store={createStore()}>
      <RequestsPage slug="acme" />
      <Toaster />
    </Provider>
  );
};

const group = (name: string) => within(screen.getByRole("list", { name }));
const linkTo = (name: string) => screen.queryByRole("link", { name });

beforeAll(pretendLayout);

beforeEach(() => {
  resetServer();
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
      organizationStatusId: DARK.organizationStatusId,
    };
    answerMutation(MOVE, () => ({
      moved: true,
      notifies: { name: "Ada Okafor" },
      undo,
    }));
    await userEvent.keyboard("js");
    await userEvent.click(
      await screen.findByRole("option", { name: /In Progress/ })
    );
    expect(sentTo(MOVE)).toEqual([
      { feedbackId: "dark", organizationStatusId: "stage-in_progress" },
    ]);
    expect(
      await screen.findByText(
        "Moved to In Progress. Ada Okafor gets a notification."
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
    answerMutation(MOVE, () => ({ moved: true, notifies: null, undo: null }));
    const bar = await select("Dark theme for reports", "Export to Notion");
    await userEvent.click(bar.getByRole("button", { name: "Stage" }));
    await userEvent.click(
      await screen.findByRole("option", { name: /Shipped/ })
    );
    expect(sentTo(MOVE)).toHaveLength(2);
    expect(await screen.findByText("2 moved to Shipped.")).toBeInTheDocument();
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
    const results = [() => null, () => Promise.reject(new Error("offline"))];
    answerMutation("feedback/actions:remove", () => results.shift()?.());
    const bar = await select("Dark theme for reports", "Export to Notion");
    await userEvent.click(
      bar.getByRole("button", { name: "More for the selection" })
    );
    await userEvent.click(
      await screen.findByRole("menuitem", { name: "Move to the trash" })
    );
    expect(
      (await screen.findAllByText("Couldn’t delete all of them.")).length
    ).toBeGreaterThan(0);
    expect(
      screen.getByText("Moved to the trash for 30 days.")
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
    expect(sentTo("feedback/actions:remove")).toEqual([{ id: "dark" }]);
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
