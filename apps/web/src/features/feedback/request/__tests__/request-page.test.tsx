import { Toaster, toast } from "@ctrl-ui/react/ui/toast";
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
import { RequestPage } from "@/features/feedback/request/request-page";
import type { Reply } from "@/features/feedback/request/thread/replies";
import { answerWorkspace } from "@/features/feedback/testing/answer-workspace";
import { reach } from "@/features/feedback/testing/reach";
import { reply } from "@/features/feedback/testing/replies";
import { detail, STAGES } from "@/features/feedback/testing/requests";
import type { RequestDetail } from "@/features/feedback/workspace/types";
import { toId, toOrgId } from "@/lib/convex-helpers";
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

const CREATE_REPLY = api.feedback.comments.create;

interface Opened {
  replies?: Reply[];
  request?: Partial<RequestDetail>;
  role?: "member" | "owner";
}

const openRequest = ({
  replies = [],
  request = {},
  role = "owner",
}: Opened = {}) => {
  answerWorkspace({ role });
  answer(api.feedback.queries.resolveId, ({ id }) => toId("feedback", id));
  answer(api.feedback.queries.get, detail({ role, ...request }));
  answer(api.feedback.comments.list, replies);
  answer(api.feedback.screenshots.getByFeedback, []);
  answer(api.feedback.subscriptions.isSubscribed, false);
  answer(api.notifications.reach.forRequest, reach());
  render(
    <Provider store={createStore()}>
      <RequestPage requestParam="dark" slug="acme" />
      <Toaster />
    </Provider>
  );
};

const openMenu = async () => {
  await userEvent.click(
    screen.getByRole("button", { name: "More for this request" })
  );
  return within(await screen.findByRole("menu"));
};

const replyField = () => screen.getByRole("textbox", { name: "Message" });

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
    expect(screen.getByText("This request is gone")).toBeVisible();
    expect(
      screen.getByRole("link", { name: "See all requests" })
    ).toHaveAttribute("href", "/dashboard/acme");
  });

  it("does not show one of another workspace", () => {
    openRequest({ request: { organizationId: toOrgId("org-other") } });
    expect(screen.getByText("This request is gone")).toBeVisible();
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

describe("a reply", () => {
  it("goes to the person who asked", async () => {
    openRequest();
    await userEvent.type(replyField(), "Coming in October");
    await userEvent.click(screen.getByRole("button", { name: /^Reply$/ }));
    expect(sentTo(CREATE_REPLY)).toEqual([
      {
        attachments: [],
        body: "Coming in October",
        feedbackId: "dark",
        isInternal: false,
        parentId: undefined,
      },
    ]);
    await waitFor(() => expect(replyField()).toHaveValue(""));
  });

  it("answers another reply, until you change your mind", async () => {
    openRequest({ replies: [reply("a")] });
    await userEvent.click(
      screen.getByRole("button", { name: /^Reply to Ada/ })
    );
    expect(screen.getByText("In reply to Ada")).toBeVisible();
    await userEvent.type(replyField(), "Soon");
    await userEvent.click(screen.getByRole("button", { name: /^Reply$/ }));
    expect(sentTo(CREATE_REPLY)).toEqual([
      expect.objectContaining({ body: "Soon", parentId: "a" }),
    ]);
  });

  it("never holds what was written as a note", async () => {
    openRequest();
    await userEvent.click(screen.getByRole("button", { name: "Note" }));
    const note = () => screen.getByRole("textbox", { name: "Team note" });
    expect(note()).toHaveFocus();
    await userEvent.keyboard("Ask Jonas first");
    await userEvent.click(screen.getByRole("button", { name: "Note" }));
    expect(replyField()).toHaveValue("");
    await userEvent.keyboard("Coming soon");
    await userEvent.click(screen.getByRole("button", { name: "Note" }));
    expect(note()).toHaveValue("Ask Jonas first");
  });

  it("is still there after a reload", async () => {
    openRequest();
    await userEvent.type(replyField(), "Half a sente");
    cleanup();
    openRequest();
    expect(replyField()).toHaveValue("Half a sente");
  });

  it("starts from the drafted one without sending it", async () => {
    openRequest({
      request: { aiDraftReply: "Hi Ada, thanks for asking." },
    });
    await userEvent.click(
      screen.getByRole("button", { name: "Use this reply" })
    );
    expect(replyField()).toHaveValue("Hi Ada, thanks for asking.");
    expect(sentTo(CREATE_REPLY)).toEqual([]);
    expect(screen.queryByRole("button", { name: "Use this reply" })).toBeNull();
  });

  it("asks before it is deleted for good, with what goes along", async () => {
    openRequest({
      replies: [
        reply("a", { canDelete: true }),
        reply("b", { parentId: toId("comments", "a") }),
      ],
    });
    await userEvent.click(
      screen.getByRole("button", { name: "Delete this reply by Ada Okafor" })
    );
    const dialog = await screen.findByRole("alertdialog", {
      name: "Delete this reply?",
    });
    expect(
      within(dialog).getByText(
        "The reply to it goes too. Both are gone for good."
      )
    ).toBeVisible();
    expect(sentTo(api.feedback.comments.remove)).toEqual([]);
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Delete reply" })
    );
    expect(sentTo(api.feedback.comments.remove)).toEqual([{ id: "a" }]);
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
    openRequest({ role: "member" });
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
});

describe("a request with the keyboard", () => {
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
