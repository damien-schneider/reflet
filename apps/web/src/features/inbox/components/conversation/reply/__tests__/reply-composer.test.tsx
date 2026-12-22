import { api } from "@reflet/backend/convex/_generated/api";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ReplyComposer } from "@/features/inbox/components/conversation/reply/reply-composer";
import {
  inboxConversation,
  testId,
} from "@/features/inbox/lib/__tests__/inbox.fixtures";
import type { InboxConversation } from "@/features/inbox/lib/inbox-types";
import { allSent, refuse, resetConvex, sentTo } from "@/testing/fake-convex";

vi.mock("convex/react", () => import("@/testing/fake-convex"));

const { send } = api.support.messages;
const ORG = testId("organizations", "org");

const renderComposer = (
  id: string,
  fields: Partial<InboxConversation> = {}
) => {
  const onClose = vi.fn();
  const view = render(
    <ReplyComposer
      conversation={inboxConversation(id, {
        user: { email: "sofia@northwind.com", name: "Sofia Klein" },
        ...fields,
      })}
      key={id}
      onClose={onClose}
      onSent={vi.fn()}
      organizationId={ORG}
    />
  );
  return { ...view, onClose };
};

beforeEach(() => {
  resetConvex();
});

describe("ReplyComposer", () => {
  it("sends with Enter and keeps the line with Shift", async () => {
    renderComposer("send");
    const reply = screen.getByRole("textbox", { name: "Reply" });
    await userEvent.type(reply, "Hello{Shift>}{Enter}{/Shift}Sofia{Enter}");
    expect(sentTo(send)).toEqual([
      {
        attachments: undefined,
        body: "Hello\nSofia",
        conversationId: "send",
      },
    ]);
    expect(reply).toHaveValue("");
  });

  it("never sends a team note to the customer", async () => {
    renderComposer("note");
    await userEvent.keyboard("n");
    const note = screen.getByRole("textbox", { name: "Team note" });
    expect(note).toHaveFocus();
    await userEvent.type(note, "They pay by card{Enter}");
    expect(allSent()).toEqual([
      [
        "support/notes/mutations:add",
        { body: "They pay by card", conversationId: "note" },
      ],
    ]);
  });

  it("keeps a reply and a note apart", async () => {
    renderComposer("apart");
    await userEvent.type(screen.getByRole("textbox"), "For Sofia");
    await userEvent.keyboard("{Escape}n");
    expect(screen.getByRole("textbox", { name: "Team note" })).toHaveValue("");
    await userEvent.keyboard("{Escape}r");
    expect(screen.getByRole("textbox", { name: "Reply" })).toHaveValue(
      "For Sofia"
    );
  });

  it("finds the draft again after you looked at somebody else", async () => {
    const first = renderComposer("one");
    await userEvent.type(screen.getByRole("textbox"), "Half a sen");
    first.unmount();
    const second = renderComposer("two");
    expect(screen.getByRole("textbox")).toHaveValue("");
    second.unmount();
    renderComposer("one");
    expect(screen.getByRole("textbox")).toHaveValue("Half a sen");
  });

  it("sends and closes in one go", async () => {
    const { onClose } = renderComposer("both");
    await userEvent.type(screen.getByRole("textbox"), "Done");
    await userEvent.keyboard("{Control>}{Shift>}{Enter}{/Shift}{/Control}");
    await vi.waitFor(() => expect(onClose).toHaveBeenCalledOnce());
    expect(sentTo(send)).toEqual([expect.objectContaining({ body: "Done" })]);
  });

  it("gives the words back when sending fails", async () => {
    refuse(send);
    renderComposer("fails");
    const reply = screen.getByRole("textbox", { name: "Reply" });
    await userEvent.type(reply, "Hello{Enter}");
    expect(await screen.findByText(/Your text is still here/)).toBeVisible();
    expect(reply).toHaveValue("Hello");
  });

  it("asks to reopen a closed conversation before replying", () => {
    renderComposer("closed", { status: "closed" });
    expect(
      screen.getByText("Reopen this conversation to reply.")
    ).toBeVisible();
    expect(screen.getByRole("textbox")).toBeDisabled();
  });
});
