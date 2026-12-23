import { api } from "@reflet/backend/convex/_generated/api";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createStore, Provider } from "jotai";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { IdeaComposer } from "@/features/portal/ideas/composer/idea-composer";
import type { PortalViewer } from "@/features/portal/shell/nav/use-portal-viewer";
import { toId } from "@/lib/convex-helpers";
import {
  answer,
  answerLater,
  resetConvex,
  sentTo,
} from "@/testing/fake-convex";
import { aPortal } from "@/testing/portal-fixture";

vi.mock("convex/react", () => import("@/testing/fake-convex"));
vi.mock("next/navigation", () => import("@/testing/fake-navigation"));

const { create } = api.feedback.mutations;
const { generateUploadUrl, getStorageUrl } = api.storage;

const ADA: PortalViewer = {
  isAdmin: false,
  isEmailVerified: true,
  isTeam: false,
  kind: "person",
  person: { name: "Ada" },
};

/** The uploads on their way, by file name. Each arrives when a test says so. */
const arrivals = new Map<string, () => void>();
const storageAt = (name: string) => `https://files.test/${name}`;

const store = (_url: string, { body }: { body: File }) =>
  new Promise<Response>((resolve) => {
    arrivals.set(body.name, () =>
      resolve(Response.json({ storageId: body.name }))
    );
  });

const arrive = async (name: string) => {
  await waitFor(() => expect(arrivals.has(name)).toBe(true));
  await act(async () => arrivals.get(name)?.());
};

const openComposer = (jotaiStore = createStore()) =>
  render(
    <Provider store={jotaiStore}>
      <IdeaComposer portal={aPortal()} viewer={ADA} />
    </Provider>
  );

const write = (title: string) =>
  userEvent.type(screen.getByRole("textbox", { name: "Your idea" }), title);
const pick = (...names: string[]) =>
  userEvent.upload(
    screen.getByLabelText("Choose images"),
    names.map((name) => new File(["png"], name, { type: "image/png" }))
  );
const signOutInAnotherTab = () =>
  act(() => {
    window.dispatchEvent(
      new StorageEvent("storage", {
        key: "reflet_signed_out",
        newValue: "true",
      })
    );
  });
const postButton = () => screen.getByRole("button", { name: "Post idea" });
const pictures = () =>
  screen.queryAllByRole("img").map((image) => image.getAttribute("src"));

beforeEach(() => {
  resetConvex();
  arrivals.clear();
  window.sessionStorage.clear();
  vi.stubGlobal("fetch", store);
  answer(generateUploadUrl, "https://upload.test");
  answer(getStorageUrl, ({ storageId }) => storageAt(storageId));
  answer(create, toId("feedback", "idea_1"));
});
afterEach(() => {
  vi.unstubAllGlobals();
});

it("waits for the slowest picture, then posts them all with their idea", async () => {
  openComposer();
  await write("Dark mode");
  await pick("small.png", "big.png");
  await arrive("small.png");
  expect(postButton()).toHaveAttribute("aria-disabled", "true");
  await userEvent.click(postButton());
  expect(sentTo(create)).toEqual([]);

  await arrive("big.png");
  await waitFor(() => expect(pictures()).toHaveLength(2));
  await userEvent.click(postButton());
  expect(sentTo(create)).toMatchObject([
    {
      attachments: [storageAt("small.png"), storageAt("big.png")],
      title: "Dark mode",
    },
  ]);
  await write("Next idea");
  expect(pictures()).toEqual([]);
});

it("does not bring back a picture removed during an upload", async () => {
  openComposer();
  await write("Dark mode");
  await pick("wrong.png");
  await arrive("wrong.png");
  await waitFor(() => expect(pictures()).toEqual([storageAt("wrong.png")]));
  await pick("right.png");
  await userEvent.click(screen.getByRole("button", { name: /^Remove/ }));
  await arrive("right.png");
  await waitFor(() => expect(pictures()).toEqual([storageAt("right.png")]));
});

it("still waits after reading another page of the portal", async () => {
  const jotaiStore = createStore();
  const page = openComposer(jotaiStore);
  await write("Dark mode");
  await pick("big.png");
  page.unmount();
  openComposer(jotaiStore);
  expect(postButton()).toHaveAttribute("aria-disabled", "true");

  await arrive("big.png");
  await waitFor(() => expect(pictures()).toEqual([storageAt("big.png")]));
  expect(postButton()).not.toHaveAttribute("aria-disabled", "true");
});

it("keeps a picture picked too late for an idea off the next one", async () => {
  const finishPosting = answerLater(create);
  openComposer();
  await write("Dark mode");
  await userEvent.click(postButton());
  await pick("late.png");
  await finishPosting(toId("feedback", "idea_1"));
  await write("Next idea");
  await arrive("late.png");
  expect(pictures()).toEqual([]);
  expect(postButton()).not.toHaveAttribute("aria-disabled", "true");
});

it("forgets the pictures on their way when somebody signs out in another tab", async () => {
  openComposer();
  await write("Dark mode");
  await pick("small.png", "big.png");
  await arrive("small.png");
  signOutInAnotherTab();
  expect(postButton()).not.toHaveAttribute("aria-disabled", "true");

  await arrive("big.png");
  await write("Next idea");
  expect(pictures()).toEqual([]);
});

it("forgets them too while another page of the portal is open", async () => {
  const jotaiStore = createStore();
  const page = openComposer(jotaiStore);
  await write("Dark mode");
  await pick("big.png");
  page.unmount();
  signOutInAnotherTab();
  await arrive("big.png");

  openComposer(jotaiStore);
  expect(screen.getByRole("textbox", { name: "Your idea" })).toHaveValue("");
  expect(pictures()).toEqual([]);
});
