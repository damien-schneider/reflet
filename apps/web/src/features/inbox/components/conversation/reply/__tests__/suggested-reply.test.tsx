import { Toaster, toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { renderComposer } from "@/features/inbox/components/conversation/reply/__tests__/reply-composer.fixtures";
import { answerLater, resetConvex, sentTo } from "@/testing/fake-convex";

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

/** Presses "Suggest reply" and hands back the moment the answer is there. */
const askForReply = async (id: string, click = userEvent.click) => {
  render(<Toaster />);
  const view = renderComposer(id);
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
  render(<Toaster />);
  renderComposer("had-words");
  await userEvent.type(reply(), "Half a sen");
  const arrive = answerLater(suggestReply);
  await press("Suggest reply");
  await arrive({ text: SUGGESTION });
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
    const { arrive, unmount } = await askForReply(id, click);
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

it("leaves the cursor in the field that somebody went on with", async () => {
  render(<input aria-label="Search" />);
  const { arrive } = await askForReply("search");
  const search = screen.getByRole("textbox", { name: "Search" });
  await userEvent.type(search, "inv");
  await arrive();
  expect(search).toHaveFocus();
  expect(reply()).toHaveValue(SUGGESTION);
});
