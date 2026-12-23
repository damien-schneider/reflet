import { Toaster, toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createStore, Provider } from "jotai";
import type { ComponentProps } from "react";
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { NewRequestDialog } from "@/features/feedback/new-request/new-request-dialog";
import { answerWorkspace } from "@/features/feedback/testing/answer-workspace";
import { card, STAGES, workspace } from "@/features/feedback/testing/requests";
import { toId } from "@/lib/convex-helpers";
import {
  answer,
  answerPart,
  refuse,
  resetConvex,
  sentTo,
} from "@/testing/fake-convex";
import { pretendLayout } from "@/testing/fake-layout";

vi.mock("convex/react", () => import("@/testing/fake-convex"));
vi.mock("next/navigation", () => import("@/testing/fake-navigation"));
vi.mock("@/lib/auth-client", () => import("@/testing/fake-auth-client"));

const CREATE = api.feedback.mutations.create;
const ADD_FOR_CUSTOMER = api.feedback.votes.addForCustomer;

type DialogProps = ComponentProps<typeof NewRequestDialog>;

const showDialog = (props: Partial<DialogProps> = {}) => {
  const onOpenChange = vi.fn();
  render(
    <Provider store={createStore()}>
      <NewRequestDialog
        onOpenChange={onOpenChange}
        open
        workspace={workspace()}
        {...props}
      />
      <Toaster />
    </Provider>
  );
  return onOpenChange;
};

const title = () =>
  screen.getByRole("textbox", { name: "What do people need?" });

const chooseAda = async () => {
  answerPart(api.organizations.content_search.searchWorkspace, {
    people: {
      items: [
        {
          company: "Halcyon",
          email: "ada@halcyon.example",
          id: "person-ada",
          image: null,
          name: "Ada Okafor",
        },
      ],
    },
  });
  await userEvent.click(screen.getByRole("button", { name: "For a customer" }));
  await userEvent.type(
    await screen.findByRole("combobox", { name: "Find a customer" }),
    "ada"
  );
  await userEvent.click(await screen.findByRole("option", { name: /Ada/ }));
};

beforeAll(pretendLayout);
beforeEach(() => {
  resetConvex();
  answerWorkspace();
  answer(CREATE, toId("feedback", "new-one"));
  window.sessionStorage.clear();
});
afterEach(() => {
  act(() => toast.dismiss());
});

describe("a new request", () => {
  it("only needs a title and Enter", async () => {
    const onOpenChange = showDialog();
    await waitFor(() => expect(title()).toHaveFocus());
    await userEvent.type(title(), "Dark mode{Enter}");
    expect(sentTo(CREATE)).toEqual([
      expect.objectContaining({
        organizationId: "org-acme",
        title: "Dark mode",
      }),
    ]);
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(await screen.findByText("Request added")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Open" })).toBeInTheDocument();
  });

  it("says what is missing instead of sending nothing", async () => {
    showDialog();
    await userEvent.click(screen.getByRole("button", { name: "Add request" }));
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Say in a few words what people need."
    );
    expect(title()).toHaveAccessibleDescription(
      "Say in a few words what people need."
    );
    expect(title()).toHaveFocus();
    expect(sentTo(CREATE)).toEqual([]);
  });

  it("does not send a word that is still being composed", () => {
    showDialog();
    fireEvent.change(title(), { target: { value: "ダーク" } });
    fireEvent.keyDown(title(), { isComposing: true, key: "Enter" });
    expect(sentTo(CREATE)).toEqual([]);
  });

  it("keeps the words when the server refuses", async () => {
    refuse(CREATE);
    const onOpenChange = showDialog();
    await userEvent.type(title(), "Dark mode{Enter}");
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Couldn’t add the request. Try again."
    );
    expect(title()).toHaveValue("Dark mode");
    expect(onOpenChange).not.toHaveBeenCalled();
  });
});

describe("who can see a new request", () => {
  it("cannot change while it saves, and can once that failed", async () => {
    let fail: (reason: Error) => void = () => undefined;
    answer(
      CREATE,
      () =>
        new Promise((_, reject) => {
          fail = reject;
        })
    );
    showDialog();
    await userEvent.type(title(), "Drop the Acme deal{Enter}");
    const teamOnly = screen.getByRole("switch", {
      name: "Only your team sees it",
    });
    await userEvent.click(teamOnly);
    expect(teamOnly).not.toBeChecked();

    act(() => fail(new Error("offline")));
    await screen.findByRole("alert");
    await userEvent.click(teamOnly);
    expect(teamOnly).toBeChecked();
  });
});

describe("a draft", () => {
  it("is still there after a reload", async () => {
    showDialog();
    await userEvent.type(title(), "Dark mode");
    cleanup();
    showDialog();
    expect(title()).toHaveValue("Dark mode");
  });

  it("stays in its own workspace", async () => {
    showDialog();
    await userEvent.type(title(), "Dark mode");
    cleanup();
    showDialog({
      workspace: workspace({ id: toId("organizations", "org-other") }),
    });
    expect(title()).toHaveValue("");
  });

  it("stays when the dialog is closed, and goes with Cancel", async () => {
    const onOpenChange = showDialog();
    await userEvent.type(title(), "Dark mode");
    await userEvent.keyboard("{Escape}");
    expect(onOpenChange).toHaveBeenCalledOnce();
    cleanup();

    showDialog();
    expect(title()).toHaveValue("Dark mode");
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    cleanup();

    showDialog();
    expect(title()).toHaveValue("");
  });

  it("is forgotten once it is sent", async () => {
    showDialog();
    await userEvent.type(title(), "Dark mode{Enter}");
    cleanup();
    showDialog();
    expect(title()).toHaveValue("");
  });
});

describe("a title that is too long", () => {
  it("is known while it is typed, and is not sent", async () => {
    showDialog();
    fireEvent.change(title(), { target: { value: "a".repeat(103) } });
    expect(screen.getByRole("alert")).toHaveTextContent(
      "The title is 3 characters too long."
    );
    await userEvent.click(screen.getByRole("button", { name: "Add request" }));
    expect(sentTo(CREATE)).toEqual([]);
  });
});

describe("a new request on the board", () => {
  const [backlog, , planned] = STAGES;

  it("starts in the stage the board suggests", async () => {
    showDialog({ board: { onMove: vi.fn(), startStage: planned } });
    await userEvent.type(title(), "Dark mode{Enter}");
    expect(sentTo(CREATE)).toEqual([
      expect.objectContaining({ organizationStatusId: planned?._id }),
    ]);
  });

  it("can move the one that is there already instead", async () => {
    const night = card("night", {
      organizationStatus: backlog,
      title: "Night mode in reports",
    });
    answer(api.duplicates.compare.search, [night]);
    const onMove = vi.fn();
    const onOpenChange = showDialog({ board: { onMove, startStage: planned } });
    await userEvent.type(title(), "A mode for the night");
    await userEvent.click(
      await screen.findByRole("button", {
        name: `Move Night mode in reports to ${planned?.name}`,
      })
    );
    expect(onMove).toHaveBeenCalledWith(
      night,
      expect.objectContaining({ _id: planned?._id })
    );
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});

it("goes on when the search for similar requests fails", async () => {
  refuse(api.duplicates.compare.search);
  answer(CREATE, toId("feedback", "new"));
  showDialog();
  await userEvent.type(title(), "Export to a spreadsheet");
  await waitFor(() => expect(title()).toHaveValue("Export to a spreadsheet"));
  await userEvent.click(screen.getByRole("button", { name: "Add request" }));
  await waitFor(() => expect(sentTo(CREATE)).toHaveLength(1));
});

describe("a request for a customer", () => {
  it("does not say that nobody was found when the search fails", async () => {
    refuse(api.organizations.content_search.searchWorkspace);
    showDialog();
    await userEvent.click(
      screen.getByRole("button", { name: "For a customer" })
    );
    await userEvent.type(
      await screen.findByRole("combobox", { name: "Find a customer" }),
      "ada"
    );
    expect(
      await screen.findByText("Couldn’t search. Change a letter to try again.")
    ).toBeVisible();
  });

  it("is written down in their name", async () => {
    showDialog();
    await chooseAda();
    await userEvent.type(title(), "Dark mode{Enter}");
    expect(sentTo(CREATE)).toEqual([
      expect.objectContaining({
        onBehalfOf: { externalUserId: "person-ada" },
      }),
    ]);
    expect(await screen.findByText("Added for Ada")).toBeInTheDocument();
  });

  it("can count on one that is there already", async () => {
    answer(api.duplicates.compare.search, [
      card("night", { title: "Night mode in reports" }),
      card("pay", { description: "", title: "Pay for the year" }),
    ]);
    showDialog();
    await chooseAda();
    await userEvent.type(title(), "A mode for the night");
    await userEvent.click(
      await screen.findByRole("button", {
        name: "Add Ada to Night mode in reports",
      })
    );
    expect(screen.queryByText("Pay for the year")).toBeNull();
    expect(sentTo(ADD_FOR_CUSTOMER)).toEqual([
      { feedbackId: "night", onBehalfOf: { externalUserId: "person-ada" } },
    ]);
    expect(sentTo(CREATE)).toEqual([]);
  });
});

describe("a new request by a member", () => {
  it("cannot choose the owner", () => {
    showDialog({ workspace: workspace({ isAdmin: false }) });
    expect(
      screen.getByRole("button", { name: "Choose a stage" })
    ).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "Choose an owner" })
    ).toBeNull();
  });
});
