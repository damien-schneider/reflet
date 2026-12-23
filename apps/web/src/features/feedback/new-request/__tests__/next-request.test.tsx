import { Toaster, toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createStore, Provider } from "jotai";
import { useState } from "react";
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
import { workspace } from "@/features/feedback/testing/requests";
import { toId } from "@/lib/convex-helpers";
import { answerLater, resetConvex, sentTo } from "@/testing/fake-convex";
import { pretendLayout } from "@/testing/fake-layout";

vi.mock("convex/react", () => import("@/testing/fake-convex"));
vi.mock("next/navigation", () => import("@/testing/fake-navigation"));
vi.mock("@/lib/auth-client", () => import("@/testing/fake-auth-client"));

const CREATE = api.feedback.mutations.create;
const NEW_ONE = toId("feedback", "new-one");

function Page() {
  const [isOpen, setIsOpen] = useState(true);
  const [store] = useState(createStore);
  return (
    <Provider store={store}>
      <button onClick={() => setIsOpen(true)} type="button">
        New request
      </button>
      <NewRequestDialog
        onOpenChange={setIsOpen}
        open={isOpen}
        workspace={workspace()}
      />
      <Toaster />
    </Provider>
  );
}

const title = () =>
  screen.getByRole("textbox", { name: "What do people need?" });
const teamOnly = () =>
  screen.getByRole("switch", { name: "Only your team sees it" });

const waitUntilClosed = () =>
  waitFor(() =>
    expect(screen.queryByRole("dialog", { name: "New request" })).toBeNull()
  );

const closeAndReopen = async () => {
  await userEvent.keyboard("{Escape}");
  await waitUntilClosed();
  await userEvent.click(screen.getByRole("button", { name: "New request" }));
};

beforeAll(pretendLayout);
beforeEach(() => {
  resetConvex();
  answerWorkspace();
  window.sessionStorage.clear();
});
afterEach(() => {
  act(() => toast.dismiss());
});

describe("the next request, while the first one is saved", () => {
  it("stays open with its words and who can see it", async () => {
    const finish = answerLater(CREATE);
    render(<Page />);
    await userEvent.type(title(), "Dark mode{Enter}");
    await closeAndReopen();
    await userEvent.clear(title());
    await userEvent.type(title(), "Drop the Acme deal");
    await userEvent.click(teamOnly());
    await finish(NEW_ONE);
    expect(await screen.findByText("Request added")).toBeInTheDocument();
    expect(title()).toHaveValue("Drop the Acme deal");
    expect(teamOnly()).toBeChecked();
    await userEvent.type(title(), "{Enter}");
    expect(sentTo(CREATE)).toEqual([
      expect.objectContaining({ title: "Dark mode" }),
      expect.objectContaining({
        isInternal: true,
        title: "Drop the Acme deal",
      }),
    ]);
  });

  it("can be started before the first one is closed", async () => {
    const finish = answerLater(CREATE);
    render(<Page />);
    await userEvent.type(title(), "Dark mode{Enter}");
    await userEvent.clear(title());
    await userEvent.type(title(), "Export to Notion");
    await finish(NEW_ONE);
    expect(title()).toHaveValue("Export to Notion");
  });

  it("starts empty when nobody wrote it yet", async () => {
    const finish = answerLater(CREATE);
    render(<Page />);
    await userEvent.type(title(), "Dark mode{Enter}");
    await closeAndReopen();
    expect(title()).toHaveValue("Dark mode");
    await finish(NEW_ONE);
    expect(title()).toHaveValue("");
  });

  it("does not keep the dialog open after an untouched one", async () => {
    const finish = answerLater(CREATE);
    render(<Page />);
    await userEvent.type(title(), "Dark mode{Enter}");
    await finish(NEW_ONE);
    await waitUntilClosed();
  });
});
