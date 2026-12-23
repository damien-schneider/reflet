import { api } from "@reflet/backend/convex/_generated/api";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderComposer } from "@/features/inbox/components/conversation/reply/__tests__/reply-composer.fixtures";
import { testId } from "@/features/inbox/lib/__tests__/inbox.fixtures";
import {
  allSent,
  answerLater,
  refuse,
  resetConvex,
  sentTo,
} from "@/testing/fake-convex";

vi.mock("convex/react", () => import("@/testing/fake-convex"));

const { send } = api.support.messages;
const { add: addNote } = api.support.notes.mutations;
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

  it("opens the one they were writing, also when there are two", async () => {
    const first = renderComposer("two-drafts");
    await userEvent.type(screen.getByRole("textbox"), "For Sofia");
    await userEvent.keyboard("{Escape}n");
    await userEvent.type(screen.getByRole("textbox"), "x");
    first.unmount();

    renderComposer("two-drafts");
    const note = screen.getByRole("textbox", { name: "Team note" });
    expect(note).toHaveValue("x");
    await userEvent.type(note, "{Backspace}Only for us");
    expect(screen.getByRole("textbox", { name: "Team note" })).toHaveValue(
      "Only for us"
    );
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

  it("lets go of the keys with Escape, also while the reply is sent", async () => {
    const store = answerLater(send);
    renderComposer("escape");
    await userEvent.type(screen.getByRole("textbox"), "Hello{Enter}{Escape}");
    await store(testId("supportMessages", "sent"));
    expect(screen.getByRole("textbox")).toHaveValue("");
    expect(screen.getByRole("textbox")).not.toHaveFocus();
    await userEvent.keyboard("n");
    expect(screen.getByRole("textbox", { name: "Team note" })).toHaveValue("");
  });

  it("keeps the reply a reply when the note before it is stored", async () => {
    const store = answerLater(addNote);
    renderComposer("note-first");
    await userEvent.keyboard("n");
    await userEvent.keyboard("Ask Theo first{Enter}{Escape}r");
    await userEvent.keyboard("Calling you ");
    await store(testId("supportNotes", "note"));
    const reply = screen.getByRole("textbox", { name: "Reply" });
    expect(reply).toHaveFocus();
    await userEvent.keyboard("in five minutes{Enter}");
    expect(sentTo(send)).toEqual([
      expect.objectContaining({ body: "Calling you in five minutes" }),
    ]);
    await userEvent.keyboard("{Escape}n");
    expect(screen.getByRole("textbox", { name: "Team note" })).toHaveValue("");
  });

  it("never sends a note as the reply that was on its way", async () => {
    const store = answerLater(send);
    renderComposer("reply-first");
    await userEvent.type(screen.getByRole("textbox"), "Hello{Enter}{Escape}n");
    await userEvent.keyboard("Do not tell her ");
    await store(testId("supportMessages", "sent"));
    await userEvent.keyboard("the price{Enter}");
    expect(sentTo(send)).toHaveLength(1);
    expect(sentTo(addNote)).toEqual([
      { body: "Do not tell her the price", conversationId: "reply-first" },
    ]);
  });

  it("keeps a note a note when the one before it is stored after you came back", async () => {
    const store = answerLater(addNote);
    const first = renderComposer("note-back");
    await userEvent.keyboard("n");
    await userEvent.keyboard("Ask Theo{Enter}");
    first.unmount();
    renderComposer("note-back");
    await userEvent.click(screen.getByRole("textbox", { name: "Team note" }));
    await store(testId("supportNotes", "note"));
    await userEvent.keyboard("Give her nothing{Enter}");
    expect(sentTo(send)).toEqual([]);
    expect(sentTo(addNote).at(-1)?.body).toBe("Give her nothing");
  });

  it("keeps the next reply when the one before it is stored after you came back", async () => {
    const store = answerLater(send);
    const first = renderComposer("reply-back");
    await userEvent.type(
      screen.getByRole("textbox"),
      "Here is the invoice{Enter}"
    );
    first.unmount();
    renderComposer("reply-back");
    const reply = screen.getByRole("textbox", { name: "Reply" });
    await userEvent.clear(reply);
    await userEvent.type(reply, "One more thing");
    await store(testId("supportMessages", "sent"));
    expect(reply).toHaveValue("One more thing");
  });

  it("forgets a reply that is stored after you left", async () => {
    const store = answerLater(send);
    const first = renderComposer("reply-gone");
    await userEvent.type(screen.getByRole("textbox"), "Hello {Enter}");
    first.unmount();
    await store(testId("supportMessages", "sent"));
    renderComposer("reply-gone");
    expect(screen.getByRole("textbox")).toHaveValue("");
  });

  it("asks to reopen a closed conversation before replying", async () => {
    renderComposer("closed", { status: "closed" });
    const reply = screen.getByRole("textbox");
    expect(reply).toHaveAccessibleDescription(
      "Reopen this conversation to reply."
    );
    await userEvent.type(reply, "Hello{Enter}");
    expect(reply).toHaveValue("");
    expect(allSent()).toEqual([]);
  });
});
