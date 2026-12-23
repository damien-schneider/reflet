import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import { act, cleanup, screen, waitFor, within } from "@testing-library/react";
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
  openRequest,
  replyField,
} from "@/features/feedback/request/__tests__/open-request";
import { reply } from "@/features/feedback/testing/replies";
import { toId } from "@/lib/convex-helpers";
import { resetConvex, sentTo } from "@/testing/fake-convex";
import { pretendLayout } from "@/testing/fake-layout";
import { router, visit } from "@/testing/fake-navigation";

vi.mock("convex/react", () => import("@/testing/fake-convex"));
vi.mock("next/navigation", () => import("@/testing/fake-navigation"));
vi.mock("@/lib/auth-client", () => import("@/testing/fake-auth-client"));

const CREATE_REPLY = api.feedback.comments.create;

beforeAll(pretendLayout);
beforeEach(() => {
  resetConvex();
  window.sessionStorage.clear();
  visit("/dashboard/acme/feedback/dark");
});
afterEach(() => {
  act(() => toast.dismiss());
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

  it("lets go of the keys with Escape, which does not leave the request", async () => {
    openRequest();
    await userEvent.keyboard("r");
    expect(replyField()).toHaveFocus();
    await userEvent.keyboard("Coming{Control>}{Enter}{/Control}{Escape}");
    expect(router.push).not.toHaveBeenCalled();
    await waitFor(() => expect(replyField()).toHaveValue(""));
    await userEvent.keyboard("s");
    expect(
      await screen.findByRole("dialog", { name: "Move to a stage" })
    ).toBeVisible();
    expect(replyField()).toHaveValue("");
  });

  it("is written in the dock that toasts keep clear of", () => {
    openRequest();
    const dock = replyField().closest("#reply-dock");
    expect(dock).toContainElement(
      screen.getByRole("button", { name: /^Reply$/ })
    );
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

describe("what was said", () => {
  const answered = reply("a", { canDelete: true });
  const itsAnswer = reply("b", {
    body: "Same here",
    parentId: toId("comments", "a"),
  });

  it("counts the replies and names the notes apart", () => {
    openRequest({
      replies: [reply("a"), reply("n", { isInternal: true, isTeam: true })],
      request: { commentCount: 1, noteCount: 1 },
    });
    expect(
      screen.getByRole("heading", { name: "1 reply, 1 team note" })
    ).toBeVisible();
  });

  it("keeps the place of a reply that was taken back", async () => {
    openRequest({
      replies: [
        itsAnswer,
        reply("a", {
          author: undefined,
          body: "Comment deleted",
          canDelete: true,
          deletedAt: 1,
          kind: "visitor",
        }),
      ],
      request: { commentCount: 1 },
    });
    expect(screen.getByRole("heading", { name: "1 reply" })).toBeVisible();
    expect(screen.getByText(/^Reply deleted/)).toBeVisible();
    expect(screen.getByText("In reply to a deleted reply")).toBeVisible();
    expect(screen.getAllByRole("article")).toHaveLength(1);
    await userEvent.click(
      screen.getByRole("button", { name: "Delete the answers to it too" })
    );
    expect(
      await screen.findByRole("alertdialog", { name: "Delete this reply?" })
    ).toHaveTextContent("The reply to it goes too.");
  });

  it("tells a member that the answers to their reply stay", async () => {
    openRequest({ replies: [itsAnswer, answered], role: "member" });
    await userEvent.click(
      screen.getByRole("button", { name: "Delete this reply by Ada Okafor" })
    );
    expect(await screen.findByRole("alertdialog")).toHaveTextContent(
      "It is gone for good. The reply to it stays."
    );
  });
});
