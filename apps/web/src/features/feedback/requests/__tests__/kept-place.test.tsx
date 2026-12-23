import { Toaster, toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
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
import { row, STAGES, stage } from "@/features/feedback/testing/requests";
import type { RequestRow } from "@/features/feedback/workspace/types";
import { listVisitAtom } from "@/store/requests";
import { answer, answerLater, resetConvex } from "@/testing/fake-convex";
import { pretendLayout } from "@/testing/fake-layout";
import { currentAddress, visit } from "@/testing/fake-navigation";

vi.mock("convex/react", () => import("@/testing/fake-convex"));
vi.mock("next/navigation", () => import("@/testing/fake-navigation"));
vi.mock("@/lib/auth-client", () => import("@/testing/fake-auth-client"));

const LIST = api.feedback.list.listByOrganization;
const MOVE = api.feedback.roadmap_moves.moveOnRoadmap;
const REMOVE = api.feedback.actions.remove;
const BACKLOG = stage("open", "Backlog");

const NAMES = ["Ada", "Bob", "Cleo", "Dan"];

/** What the server has. It answers at once, like an optimistic change. */
let requests: RequestRow[] = [];

const change = (next: RequestRow[]) => {
  requests = next;
  answer(LIST, next);
};

const without = (...ids: string[]) =>
  requests.filter(({ _id }) => !ids.includes(_id));

const moveTo = (id: string, stageId: string) =>
  requests.map((request) => {
    const to = STAGES.find(({ _id }) => _id === stageId);
    return request._id === id && to
      ? {
          ...request,
          organizationStatus: to,
          organizationStatusId: to._id,
          status: to.semanticStatus,
        }
      : request;
  });

const showList = (store = createStore()) => {
  render(
    <Provider store={store}>
      <RequestsPage slug="acme" />
      <Toaster />
      <input aria-label="Elsewhere" />
    </Provider>
  );
  return store;
};

const linkTo = (name: string) => screen.getByRole("link", { name });
/** Tab goes on from there: not the whole page, but what holds the list. */
const expectFocusOnEmptyList = () => {
  expect(document.body).not.toHaveFocus();
  expect(document.activeElement).toContainElement(
    screen.getByText("No requests yet")
  );
};

const focusOn = (name: string) => act(() => linkTo(name).focus());

const chooseInMenu = async (name: string, item: string) => {
  fireEvent.contextMenu(linkTo(name));
  await userEvent.click(await screen.findByRole("menuitem", { name: item }));
};

const selectAll = async (...names: string[]) => {
  for (const name of names) {
    await userEvent.click(
      screen.getByRole("checkbox", { name: `Select ${name}` })
    );
  }
  return within(screen.getByRole("region", { name: "Selected requests" }));
};

/** Longer than a popup takes to close and to look for its button. */
const settle = () =>
  act(() => new Promise((resolve) => setTimeout(resolve, 50)));

beforeAll(pretendLayout);

beforeEach(() => {
  resetConvex();
  window.sessionStorage.clear();
  visit("/dashboard/acme");
  answerWorkspace();
  change(NAMES.map((title) => row(title.toLowerCase(), { title })));
  answer(REMOVE, ({ id }) => {
    change(without(id));
    return true;
  });
  answer(MOVE, ({ feedbackId, organizationStatusId }) => {
    change(moveTo(feedbackId, organizationStatusId));
    return { moved: true, notifies: null, undo: null };
  });
});

afterEach(() => {
  vi.useRealTimers();
  act(() => toast.dismiss());
});

describe("a row that goes to the trash from its menu", () => {
  it("leaves the focus to the row that takes its place", async () => {
    showList();
    await userEvent.keyboard("jj");
    await chooseInMenu("Bob", "Move to the trash");
    await settle();
    expect(linkTo("Cleo")).toHaveFocus();
    await userEvent.keyboard("j");
    expect(linkTo("Dan")).toHaveFocus();
  });

  it("leaves it to the row before when it was the last", async () => {
    showList();
    focusOn("Dan");
    await chooseInMenu("Dan", "Move to the trash");
    await settle();
    expect(linkTo("Cleo")).toHaveFocus();
  });

  it("leaves it to the list when no row is left", async () => {
    change([row("ada", { title: "Ada" })]);
    showList();
    focusOn("Ada");
    await chooseInMenu("Ada", "Move to the trash");
    await settle();
    expectFocusOnEmptyList();
    await userEvent.tab();
    expect(
      screen.getByRole("button", { name: "Add one you heard this week" })
    ).toHaveFocus();
  });
});

describe("a row that a change takes off the list", () => {
  it("leaves the focus to the next one when a filter hides it", async () => {
    visit(`/dashboard/acme?status=${BACKLOG._id}`);
    showList();
    await userEvent.keyboard("jjs");
    await userEvent.click(
      await screen.findByRole("option", { name: /Planned/ })
    );
    await settle();
    expect(screen.queryByRole("link", { name: "Bob" })).toBeNull();
    expect(linkTo("Cleo")).toHaveFocus();
  });

  it("leaves it to the next one when it joins its new group", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    showList();
    act(() => linkTo("Bob").focus());
    await userEvent.keyboard("s");
    await userEvent.click(
      await screen.findByRole("option", { name: /Shipped/ })
    );
    focusOn("Bob");
    await act(() => vi.advanceTimersByTimeAsync(6000));
    expect(screen.queryByRole("link", { name: "Bob" })).toBeNull();
    expect(linkTo("Cleo")).toHaveFocus();
  });

  it("moves on when the server answers later", async () => {
    visit("/dashboard/acme?audience=everyone&assignee=none");
    showList();
    focusOn("Bob");
    await userEvent.keyboard("a");
    await userEvent.click(
      await screen.findByRole("option", { name: /Theo Martin/ })
    );
    await settle();
    change(
      requests.map((request) =>
        request.title === "Bob" ? { ...request, assigneeId: "user-2" } : request
      )
    );
    expect(linkTo("Cleo")).toHaveFocus();
  });
});

describe("many rows that go at once", () => {
  const trashThem = async (bar: Awaited<ReturnType<typeof selectAll>>) => {
    await userEvent.click(
      bar.getByRole("button", { name: "More for the selection" })
    );
    await userEvent.click(
      await screen.findByRole("menuitem", { name: "Move to the trash" })
    );
    await settle();
  };

  it("leave the focus to the first row after them", async () => {
    showList();
    await trashThem(await selectAll("Cleo", "Bob"));
    expect(linkTo("Dan")).toHaveFocus();
    expect(
      screen.queryByRole("region", { name: "Selected requests" })
    ).toBeNull();
  });

  it("leave it to the row before them at the end", async () => {
    showList();
    await trashThem(await selectAll("Cleo", "Dan"));
    expect(linkTo("Bob")).toHaveFocus();
  });

  it("leave it to the list when they were all of them", async () => {
    showList();
    await trashThem(await selectAll(...NAMES));
    expectFocusOnEmptyList();
  });

  it("do not take it back when the server is slow", async () => {
    showList();
    const finish = answerLater(REMOVE);
    const bar = await selectAll("Ada");
    await trashThem(bar);
    act(() => screen.getByRole("textbox", { name: "Elsewhere" }).focus());
    change(without("ada"));
    await finish(true);
    expect(screen.getByRole("textbox", { name: "Elsewhere" })).toHaveFocus();
  });

  it("leave it to the next row when a filter hides them", async () => {
    visit(`/dashboard/acme?status=${BACKLOG._id}`);
    showList();
    const bar = await selectAll("Ada", "Bob");
    await userEvent.click(bar.getByRole("button", { name: "Stage" }));
    await userEvent.click(
      await screen.findByRole("option", { name: /Planned/ })
    );
    await settle();
    expect(linkTo("Cleo")).toHaveFocus();
  });

  it("lead to the next row when the selection is cleared after that", async () => {
    visit(`/dashboard/acme?status=${BACKLOG._id}`);
    showList();
    const bar = await selectAll("Ada", "Bob");
    change(
      moveTo("ada", "stage-planned").map((request) =>
        request.title === "Bob"
          ? { ...request, organizationStatusId: STAGES[2]?._id }
          : request
      )
    );
    await userEvent.click(
      bar.getByRole("button", { name: "Clear the selection" })
    );
    expect(linkTo("Cleo")).toHaveFocus();
  });
});

describe("a change of a teammate", () => {
  it("does not take the focus from elsewhere on the page", async () => {
    showList();
    focusOn("Bob");
    const search = screen.getByRole("searchbox", { name: "Search requests" });
    await userEvent.click(search);
    change(without("bob"));
    expect(search).toHaveFocus();
  });

  it("does not give it to somebody who has it nowhere", () => {
    showList();
    focusOn("Bob");
    act(() => linkTo("Bob").blur());
    change(without("bob"));
    expect(document.body).toHaveFocus();
  });

  it("does not move it from another row", () => {
    showList();
    focusOn("Cleo");
    change(without("bob"));
    expect(linkTo("Cleo")).toHaveFocus();
  });

  it("leads on when it takes the very row somebody is on", () => {
    showList();
    focusOn("Bob");
    change(without("bob"));
    expect(linkTo("Cleo")).toHaveFocus();
  });
});

describe("a merge", () => {
  it("leads back to the row that took the place of the merged one", async () => {
    const store = showList();
    focusOn("Bob");
    await chooseInMenu("Bob", "Compare with another");
    expect(currentAddress()).toContain("/feedback/duplicates");
    expect(store.get(listVisitAtom)).toMatchObject({
      href: "/dashboard/acme",
      openedId: "bob",
    });
  });

  it("finds the next row on the way back", async () => {
    const store = createStore();
    store.set(listVisitAtom, {
      href: "/dashboard/acme",
      openedId: requests[1]?._id ?? null,
      order: requests.map(({ _id }) => _id),
    });
    change(without("bob"));
    showList(store);
    await waitFor(() => expect(linkTo("Cleo")).toHaveFocus());
  });
});
