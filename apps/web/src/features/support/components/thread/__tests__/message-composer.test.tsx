import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ConvexError } from "convex/values";
import { beforeEach, expect, it, vi } from "vitest";
import { MessageComposer } from "@/features/support/components/thread/message-composer";
import type { DraftFilesState } from "@/features/support/hooks/use-draft-files";
import { toId } from "@/lib/convex-helpers";
import { forgetPerson } from "@/store/tab-atom";

const conversationId = toId("supportConversations", "conversation_1");
const field = { label: "Reply", placeholder: "Write a reply…" };
const draftFiles = (filename: string): DraftFilesState => ({
  add: vi.fn(),
  clear: vi.fn(),
  files: [
    {
      contentType: "application/pdf",
      file: new File(["%PDF"], filename, { type: "application/pdf" }),
      filename,
      id: filename,
      startedAt: 0,
      state: "ready",
      upload: new Promise(() => undefined),
    },
  ],
  finishUploads: vi.fn(),
  remove: vi.fn(),
});
const reportError = vi.fn();
vi.stubGlobal("reportError", reportError);

beforeEach(() => {
  // Vitest cannot read the files of jsdom.
  vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:file");
  vi.spyOn(URL, "revokeObjectURL").mockReturnValue();
  forgetPerson();
});

it("sends on Enter and clears the field", async () => {
  const onSend = vi.fn(() => Promise.resolve());
  render(
    <MessageComposer
      conversationId={conversationId}
      field={field}
      onSend={onSend}
    />
  );
  const reply = screen.getByRole("textbox", { name: "Reply" });

  await userEvent.type(reply, "Thanks for the report{Enter}");

  expect(onSend).toHaveBeenCalledWith("Thanks for the report");
  expect(reply).toHaveValue("");
});

it("keeps Shift+Enter as a newline instead of sending", async () => {
  const onSend = vi.fn(() => Promise.resolve());
  render(
    <MessageComposer
      conversationId={conversationId}
      field={field}
      onSend={onSend}
    />
  );
  const reply = screen.getByRole("textbox", { name: "Reply" });

  await userEvent.type(reply, "First line{Shift>}{Enter}{/Shift}Second");

  expect(onSend).not.toHaveBeenCalled();
  expect(reply).toHaveValue("First line\nSecond");
});

it("still has the words after a reload, only in their conversation", async () => {
  const onSend = vi.fn(() => Promise.resolve());
  const show = (id: string) =>
    render(
      <MessageComposer
        conversationId={toId("supportConversations", id)}
        field={field}
        onSend={onSend}
      />
    );
  const reply = () => screen.getByRole("textbox", { name: "Reply" });
  const first = show("one");
  await userEvent.type(reply(), "Half a sen");
  first.unmount();

  const second = show("two");
  expect(reply()).toHaveValue("");
  second.unmount();

  show("one");
  await userEvent.type(reply(), "tence{Enter}");
  expect(onSend).toHaveBeenCalledWith("Half a sentence");
  await waitFor(() => expect(reply()).toHaveValue(""));
});

it("keeps the next answer when the one before it is stored after they came back", async () => {
  let store = () => {};
  const onSend = () =>
    new Promise<void>((resolve) => {
      store = resolve;
    });
  const show = () =>
    render(
      <MessageComposer
        conversationId={conversationId}
        field={field}
        onSend={onSend}
      />
    );
  const reply = () => screen.getByRole("textbox", { name: "Reply" });
  const first = show();
  await userEvent.type(reply(), "Here is the file{Enter}");
  first.unmount();
  show();
  await userEvent.clear(reply());
  await userEvent.type(reply(), "One more thing");
  await act(async () => store());
  expect(reply()).toHaveValue("One more thing");
});

it("keeps the draft and explains the failure when sending fails", async () => {
  const onSend = vi.fn(() => Promise.reject(new Error("offline")));
  render(
    <MessageComposer
      conversationId={conversationId}
      field={field}
      onSend={onSend}
    />
  );
  const reply = screen.getByRole("textbox", { name: "Reply" });

  await userEvent.type(reply, "Are you there?{Enter}");

  await waitFor(() =>
    expect(screen.getByRole("status")).toHaveTextContent(
      "Your text is still here, so you can try again"
    )
  );
  expect(reply).toHaveValue("Are you there?");
  expect(reportError).not.toHaveBeenCalled();
});

it("says to wait instead of blaming the connection when rate limited", async () => {
  const onSend = vi.fn(() =>
    Promise.reject(new ConvexError({ kind: "RateLimited" }))
  );
  render(
    <MessageComposer
      conversationId={conversationId}
      field={field}
      onSend={onSend}
    />
  );

  await userEvent.type(
    screen.getByRole("textbox", { name: "Reply" }),
    "Hello?{Enter}"
  );

  await waitFor(() =>
    expect(screen.getByRole("status")).toHaveTextContent("Wait a few minutes")
  );
});

it("sends a file without any words", async () => {
  const onSend = vi.fn(() => Promise.resolve());
  const files = draftFiles("seats.pdf");
  render(
    <MessageComposer
      conversationId={conversationId}
      field={field}
      files={files}
      onSend={onSend}
    />
  );
  expect(screen.getByText("seats.pdf")).toBeInTheDocument();

  await userEvent.click(screen.getByRole("button", { name: "Send" }));
  expect(onSend).toHaveBeenCalledWith("");
});

it("takes files from the paperclip and lets go of them", async () => {
  const files = draftFiles("seats.pdf");
  render(
    <MessageComposer
      conversationId={conversationId}
      field={field}
      files={files}
      onSend={vi.fn()}
    />
  );
  const chosen = new File(["%PDF"], "rows.pdf", { type: "application/pdf" });

  await userEvent.upload(
    screen.getByLabelText("Attach files", { selector: "input" }),
    chosen
  );
  expect(files.add).toHaveBeenCalledWith([chosen]);

  await userEvent.click(
    screen.getByRole("button", { name: "Remove seats.pdf" })
  );
  expect(files.remove).toHaveBeenCalledWith("seats.pdf");
});

it("has no paperclip where files cannot be sent", () => {
  render(
    <MessageComposer
      conversationId={conversationId}
      field={field}
      onSend={vi.fn()}
    />
  );
  expect(screen.queryByRole("button", { name: "Attach a file" })).toBeNull();
});

it("blocks replies and says why when the conversation is closed", () => {
  render(
    <MessageComposer
      conversationId={conversationId}
      field={{ ...field, disabledReason: "Reopen this conversation to reply" }}
      onSend={vi.fn()}
    />
  );
  const reply = screen.getByRole("textbox", { name: "Reply" });

  expect(reply).toHaveAttribute("readonly");
  expect(reply).toHaveAttribute(
    "placeholder",
    "Reopen this conversation to reply"
  );
});
