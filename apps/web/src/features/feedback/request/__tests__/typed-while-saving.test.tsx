import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import { act, cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createStore } from "jotai";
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
  answerRequest,
  openMenu,
  openRequest,
  replyField,
} from "@/features/feedback/request/__tests__/open-request";
import { detail } from "@/features/feedback/testing/requests";
import { toId } from "@/lib/convex-helpers";
import {
  decisionEditsAtom,
  NO_DRAFTS,
  replyDraftsAtom,
  requestTextEditsAtom,
} from "@/store/requests";
import { answerLater, resetConvex, sentTo } from "@/testing/fake-convex";
import { pretendLayout } from "@/testing/fake-layout";
import { visit } from "@/testing/fake-navigation";

vi.mock("convex/react", () => import("@/testing/fake-convex"));
vi.mock("next/navigation", () => import("@/testing/fake-navigation"));
vi.mock("@/lib/auth-client", () => import("@/testing/fake-auth-client"));

const press = (name: RegExp | string) =>
  userEvent.click(screen.getByRole("button", { name }));

const decisionField = () =>
  screen.getByRole("textbox", { name: "What we decided" });

beforeAll(pretendLayout);
beforeEach(() => {
  resetConvex();
  window.sessionStorage.clear();
  visit("/dashboard/acme/feedback/dark");
});
afterEach(() => {
  act(() => toast.dismiss());
});

describe("words typed while the ones before are saved", () => {
  it("stay in the next reply after a look at another page", async () => {
    const finish = answerLater(api.feedback.comments.create);
    const store = openRequest();
    await userEvent.type(replyField(), "Coming in October");
    await press("Reply");
    cleanup();
    openRequest({ store });
    await userEvent.clear(replyField());
    await userEvent.type(replyField(), "It also exports now");
    await finish(toId("comments", "c1"));
    expect(replyField()).toHaveValue("It also exports now");
  });

  it("are gone with the reply when nobody changed it", async () => {
    const finish = answerLater(api.feedback.comments.create);
    const store = openRequest();
    await userEvent.type(replyField(), "Coming in October");
    await press("Reply");
    cleanup();
    openRequest({ store });
    await finish(toId("comments", "c1"));
    expect(replyField()).toHaveValue("");
  });

  it("are gone while a new picture stays for the next reply", async () => {
    const finish = answerLater(api.feedback.comments.create);
    const store = openRequest();
    await userEvent.type(replyField(), "Here is how it looks");
    await press("Reply");
    const late = "https://files.test/late.png";
    act(() =>
      store.set(replyDraftsAtom, ({ dark: drafts = NO_DRAFTS }) => ({
        dark: { ...drafts, reply: { ...drafts.reply, files: [late] } },
      }))
    );
    await finish(toId("comments", "c1"));
    expect(replyField()).toHaveValue("");
    expect(store.get(replyDraftsAtom).dark?.reply.files).toEqual([late]);
  });

  it("are gone when they pick the next reply to answer meanwhile", async () => {
    const finish = answerLater(api.feedback.comments.create);
    const store = openRequest();
    await userEvent.type(replyField(), "Coming in October");
    await press("Reply");
    const replyTo = { id: toId("comments", "r1"), name: "Ada" };
    act(() =>
      store.set(replyDraftsAtom, ({ dark: drafts = NO_DRAFTS }) => ({
        dark: { ...drafts, reply: { ...drafts.reply, replyTo } },
      }))
    );
    await finish(toId("comments", "c1"));
    expect(replyField()).toHaveValue("");
    expect(screen.getByText("In reply to Ada")).toBeVisible();
  });

  it("stay in what the team decided", async () => {
    const finish = answerLater(api.feedback.decision.save);
    openRequest();
    await press("Write down what you decided");
    await userEvent.type(decisionField(), "Not this year.");
    await press("Save");
    await userEvent.type(decisionField(), " Ask again in May.");
    answerRequest({ request: { decision: "Not this year." } });
    await finish(null);
    expect(decisionField()).toHaveValue("Not this year. Ask again in May.");
  });

  it("stay in the request", async () => {
    const finish = answerLater(api.feedback.mutations.update);
    openRequest();
    const menu = await openMenu();
    await userEvent.click(menu.getByRole("menuitem", { name: /^Edit/ }));
    const title = () =>
      screen.getByRole("textbox", { name: "What do people need?" });
    await userEvent.clear(title());
    await userEvent.type(title(), "Dark theme ");
    await press("Save");
    await userEvent.type(title(), "for charts");
    await finish(toId("feedback", "dark"));
    expect(title()).toHaveValue("Dark theme for charts");
  });
});

const titleField = () =>
  screen.queryByRole("textbox", { name: "What do people need?" });

const openEditor = async () => {
  const menu = await openMenu();
  await userEvent.click(menu.getByRole("menuitem", { name: /^Edit/ }));
};

describe("an editor closed with Cancel while it saves", () => {
  it("stays closed once the decision is saved", async () => {
    const finish = answerLater(api.feedback.decision.save);
    const store = openRequest();
    await press("Write down what you decided");
    await userEvent.type(decisionField(), "Not this year.");
    await press("Save");
    await press("Cancel");
    await finish(null);
    expect(
      screen.queryByRole("textbox", { name: "What we decided" })
    ).toBeNull();
    expect(store.get(decisionEditsAtom)).toEqual({});
  });

  it("stays closed once the request is saved", async () => {
    const finish = answerLater(api.feedback.mutations.update);
    const store = openRequest();
    await openEditor();
    await userEvent.keyboard(" at night");
    await press("Save");
    await press("Cancel");
    await finish(toId("feedback", "dark"));
    expect(titleField()).toBeNull();
    expect(store.get(requestTextEditsAtom)).toEqual({});
  });
});

it("a space left at the end of the title does not keep the editor open", async () => {
  const store = createStore();
  const { description, title } = detail();
  store.set(requestTextEditsAtom, {
    dark: {
      from: { description, title },
      to: { description: "New words", title: `${title} ` },
    },
  });
  openRequest({ store });
  await press("Save");
  expect(sentTo(api.feedback.mutations.update)).toEqual([
    { description: "New words", id: "dark" },
  ]);
  await waitFor(() => expect(titleField()).toBeNull());
  expect(store.get(requestTextEditsAtom)).toEqual({});
});
