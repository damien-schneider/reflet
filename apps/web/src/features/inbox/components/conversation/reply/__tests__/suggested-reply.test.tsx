import { Toaster, toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderComposer } from "@/features/inbox/components/conversation/reply/__tests__/reply-composer.fixtures";
import { testId } from "@/features/inbox/lib/__tests__/inbox.fixtures";
import {
  answer,
  answerLater,
  resetConvex,
  sentTo,
} from "@/testing/fake-convex";

vi.mock("convex/react", () => import("@/testing/fake-convex"));

const { send } = api.support.messages;
const { add: addNote } = api.support.notes.mutations;
const { suggestReply } = api.support.suggestions.actions;
const SUGGESTION = "We will refund you in full by [date].";
const OFFER = "The suggested reply to Sofia is ready";

const reply = () => screen.getByRole("textbox", { name: "Reply" });
const note = () => screen.getByRole("textbox", { name: "Team note" });
const press = (name: string) =>
  userEvent.click(screen.getByRole("button", { name }));

interface Asking {
  click?: typeof userEvent.click;
  /** What the reply says already. */
  words?: string;
}

/** Presses "Suggest reply" and hands back the moment the answer is there. */
const askForReply = async (
  id: string,
  { click = userEvent.click, words }: Asking = {}
) => {
  render(<Toaster />);
  const view = renderComposer(id);
  if (words) {
    await userEvent.type(reply(), words);
  }
  const arrive = answerLater(suggestReply);
  await click(screen.getByRole("button", { name: "Suggest reply" }));
  return { ...view, arrive: () => arrive({ text: SUGGESTION }) };
};

beforeEach(() => {
  window.sessionStorage.clear();
  resetConvex();
});

afterEach(() => {
  act(() => toast.dismiss());
});

it("fills the reply and puts the cursor in it", async () => {
  const { arrive } = await askForReply("waits");
  await arrive();
  expect(reply()).toHaveValue(SUGGESTION);
  expect(reply()).toHaveFocus();
  expect(screen.queryByText(OFFER)).toBeNull();
});

it("gives back the draft that it was asked to replace", async () => {
  const { arrive } = await askForReply("had-words", { words: "Half a sen" });
  await arrive();
  expect(reply()).toHaveValue(SUGGESTION);
  await press("Undo");
  expect(reply()).toHaveValue("Half a sen");
});

it("never turns an open note into a reply", async () => {
  const { arrive, unmount } = await askForReply("note");
  await press("Note");
  await userEvent.type(note(), "He always complains,");
  unmount();
  renderComposer("note");
  await userEvent.click(note());
  await arrive();
  await userEvent.keyboard(" give him nothing{Enter}");
  expect(sentTo(send)).toEqual([]);
  expect(sentTo(addNote)).toEqual([
    expect.objectContaining({ body: "He always complains, give him nothing" }),
  ]);
});

/** Safari gives a pressed button no focus. */
const clickInSafari = async (button: Element) => {
  fireEvent.click(button);
};

it.each([
  { browser: "Chrome", click: userEvent.click },
  { browser: "Safari", click: clickInSafari },
])(
  "opens the note again for somebody who was elsewhere when it came, in $browser",
  async ({ browser, click }) => {
    const id = `away-${browser}`;
    const { arrive, unmount } = await askForReply(id, { click });
    await press("Note");
    await userEvent.type(note(), "He always complains");
    unmount();
    await arrive();
    renderComposer(id);
    expect(note()).toHaveValue("He always complains");
    await press("Note");
    expect(reply()).toHaveValue(SUGGESTION);
  }
);

it("leaves the words alone that were typed meanwhile, and offers itself", async () => {
  const { arrive } = await askForReply("typed");
  await userEvent.type(reply(), "Sorry, we do not ref");
  await arrive();
  await userEvent.keyboard("und");
  expect(reply()).toHaveValue("Sorry, we do not refund");
  expect(await screen.findByText(OFFER)).toBeInTheDocument();
  await press("Use it");
  expect(reply()).toHaveValue(SUGGESTION);
  await waitFor(() => expect(screen.queryByText(OFFER)).toBeNull());
  await press("Undo");
  expect(reply()).toHaveValue("Sorry, we do not refund");
});

it("does not fill the field again after an answer was sent", async () => {
  const { arrive } = await askForReply("answered");
  await userEvent.type(reply(), "Done{Enter}");
  await waitFor(() => expect(reply()).toHaveValue(""));
  await arrive();
  expect(reply()).toHaveValue("");
  expect(await screen.findByText(OFFER)).toBeInTheDocument();
});

describe("a suggestion that comes while their own reply is sent", () => {
  /** Their reply goes out while the suggestion is on its way. */
  const sendMeanwhile = async (id: string) => {
    const { arrive } = await askForReply(id, { words: "No refund, sorry." });
    let settle: { fail: () => void; store: () => void } | undefined;
    const sending = new Promise<Id<"supportMessages">>((resolve, reject) => {
      settle = {
        fail: () => reject(new Error("offline")),
        store: () => resolve(testId("supportMessages", "sent")),
      };
    });
    answer(send, () => sending);
    await userEvent.type(reply(), "{Enter}");
    return {
      arrive,
      fail: () => act(async () => settle?.fail()),
      store: () => act(async () => settle?.store()),
    };
  };

  it("leaves their words for the next try when that one fails", async () => {
    const { arrive, fail } = await sendMeanwhile("send-fails");
    await arrive();
    expect(reply()).toHaveValue("No refund, sorry.");
    expect(screen.queryByText(OFFER)).toBeNull();
    await fail();
    expect(screen.getByText(/Your text is still here/)).toBeVisible();
    expect(await screen.findByText(OFFER)).toBeInTheDocument();
    await userEvent.type(reply(), "{Enter}");
    expect(sentTo(send).map(({ body }) => body)).toEqual([
      "No refund, sorry.",
      "No refund, sorry.",
    ]);
  });

  it("offers itself, and never the reply that was sent", async () => {
    const { arrive, store } = await sendMeanwhile("send-works");
    await arrive();
    expect(screen.queryByText(OFFER)).toBeNull();
    await store();
    expect(reply()).toHaveValue("");
    expect(await screen.findByText(OFFER)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Undo" })).toBeNull();
  });

  it("is not asked for in the first place", async () => {
    const store = answerLater(send);
    renderComposer("send-first");
    const button = screen.getByRole("button", { name: "Suggest reply" });
    await userEvent.type(reply(), "No refund, sorry.{Enter}");
    expect(button).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(button);
    expect(sentTo(suggestReply)).toEqual([]);
    await store(testId("supportMessages", "sent"));
    expect(button).not.toHaveAttribute("aria-disabled", "true");
  });
});

it("opens the reply when it is used while a note is open", async () => {
  const { arrive } = await askForReply("use-in-note");
  await userEvent.type(reply(), "Sorry");
  await press("Note");
  await userEvent.type(note(), "Ask Theo");
  await arrive();
  await press("Use it");
  expect(reply()).toHaveValue(SUGGESTION);
  await press("Note");
  expect(note()).toHaveValue("Ask Theo");
});

it("opens the reply too when they left and came back to a note", async () => {
  const { arrive, unmount } = await askForReply("use-after-return");
  await userEvent.type(reply(), "x{Backspace}");
  await press("Note");
  await userEvent.type(note(), "Ask Theo");
  unmount();
  await arrive();
  renderComposer("use-after-return");
  expect(note()).toHaveValue("Ask Theo");
  await press("Use it");
  expect(reply()).toHaveValue(SUGGESTION);
  await press("Note");
  expect(note()).toHaveValue("Ask Theo");
});

it("leaves the note open that they write to somebody else", async () => {
  const { arrive, unmount } = await askForReply("use-elsewhere");
  await userEvent.type(reply(), "x{Backspace}");
  unmount();
  await arrive();
  const other = renderComposer("somebody-else");
  await press("Note");
  await press("Use it");
  expect(note()).toHaveValue("");
  other.unmount();
  renderComposer("use-elsewhere");
  expect(reply()).toHaveValue(SUGGESTION);
});

it("is still the open one when they come back, also with a note", async () => {
  const id = "filled-beside-note";
  const { unmount } = renderComposer(id);
  await press("Note");
  await userEvent.type(note(), "He always complains");
  await press("Note");
  const arrive = answerLater(suggestReply);
  await press("Suggest reply");
  await arrive({ text: SUGGESTION });
  expect(reply()).toHaveValue(SUGGESTION);
  unmount();
  renderComposer(id);
  expect(reply()).toHaveValue(SUGGESTION);
});

it("keeps the note the open one when they undo it from there", async () => {
  const id = "undone-from-note";
  const { arrive, unmount } = await askForReply(id, { words: "Half a sen" });
  await arrive();
  await press("Note");
  await userEvent.type(note(), "Ask Theo");
  await press("Undo");
  expect(note()).toHaveValue("Ask Theo");
  unmount();
  renderComposer(id);
  expect(note()).toHaveValue("Ask Theo");
  await press("Note");
  expect(reply()).toHaveValue("Half a sen");
});

it("leaves the cursor in the field that somebody went on with", async () => {
  render(<input aria-label="Search" />);
  const { arrive } = await askForReply("search");
  const search = screen.getByRole("textbox", { name: "Search" });
  await userEvent.type(search, "inv");
  await arrive();
  expect(search).toHaveFocus();
  expect(reply()).toHaveValue(SUGGESTION);
});
