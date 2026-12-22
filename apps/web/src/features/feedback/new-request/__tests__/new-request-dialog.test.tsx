import { Toaster, toast } from "@ctrl-ui/react/ui/toast";
import { act, fireEvent, render, screen } from "@testing-library/react";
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
import { NewRequestDialog } from "@/features/feedback/new-request/new-request-dialog";
import { pretendLayout } from "@/features/feedback/testing/fakes/layout";
import {
  answerMutation,
  answerQuery,
  resetServer,
  sentTo,
} from "@/features/feedback/testing/fakes/server";
import { answerWorkspace } from "@/features/feedback/testing/fakes/workspace-server";
import { card, workspace } from "@/features/feedback/testing/requests";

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

const CREATE = "feedback/mutations:create";
const ADD_FOR_CUSTOMER = "feedback/votes:addForCustomer";

const store = createStore();

const showDialog = (isAdmin = true) => {
  const onOpenChange = vi.fn();
  render(
    <Provider store={store}>
      <NewRequestDialog
        onOpenChange={onOpenChange}
        open
        workspace={workspace({ isAdmin })}
      />
      <Toaster />
    </Provider>
  );
  return onOpenChange;
};

const title = () =>
  screen.getByRole("textbox", { name: "What do people need?" });

const chooseAda = async () => {
  answerQuery("organizations/content_search:searchWorkspace", () => ({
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
  }));
  await userEvent.click(screen.getByRole("button", { name: "For a customer" }));
  await userEvent.type(
    await screen.findByRole("combobox", { name: "Find a customer" }),
    "ada"
  );
  await userEvent.click(await screen.findByRole("option", { name: /Ada/ }));
};

beforeAll(pretendLayout);
beforeEach(() => {
  resetServer();
  answerWorkspace();
  answerMutation(CREATE, () => "new-one");
});
afterEach(() => {
  act(() => toast.dismiss());
});

describe("a new request", () => {
  it("only needs a title and Enter", async () => {
    const onOpenChange = showDialog();
    expect(title()).toHaveFocus();
    await userEvent.type(title(), "Dark mode{Enter}");
    expect(sentTo(CREATE)).toEqual([
      expect.objectContaining({
        organizationId: "org-acme",
        title: "Dark mode",
      }),
    ]);
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(await screen.findByText("Request added.")).toBeInTheDocument();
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
    expect(sentTo(CREATE)).toEqual([]);
  });

  it("does not send a word that is still being composed", () => {
    showDialog();
    fireEvent.change(title(), { target: { value: "ダーク" } });
    fireEvent.keyDown(title(), { isComposing: true, key: "Enter" });
    expect(sentTo(CREATE)).toEqual([]);
    fireEvent.change(title(), { target: { value: "" } });
  });

  it("keeps the words when the server refuses", async () => {
    answerMutation(CREATE, () => {
      throw new Error("offline");
    });
    const onOpenChange = showDialog();
    await userEvent.type(title(), "Dark mode{Enter}");
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Couldn’t add it. Try again."
    );
    expect(title()).toHaveValue("Dark mode");
    expect(onOpenChange).not.toHaveBeenCalled();
    await userEvent.clear(title());
  });
});

describe("a request for a customer", () => {
  it("is written down in their name", async () => {
    showDialog();
    await chooseAda();
    await userEvent.type(title(), "Dark mode{Enter}");
    expect(sentTo(CREATE)).toEqual([
      expect.objectContaining({
        onBehalfOf: { externalUserId: "person-ada" },
      }),
    ]);
    expect(await screen.findByText("Added for Ada.")).toBeInTheDocument();
  });

  it("can count on one that is there already", async () => {
    answerQuery("duplicates/compare:search", () => [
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
    showDialog(false);
    expect(
      screen.getByRole("button", { name: "Choose a stage" })
    ).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "Choose an owner" })
    ).toBeNull();
  });
});
