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
  answerRequest,
  openMenu,
  openRequest,
  replyField,
} from "@/features/feedback/request/__tests__/open-request";
import { toId } from "@/lib/convex-helpers";
import {
  answer,
  answerLater,
  resetConvex,
  sentTo,
} from "@/testing/fake-convex";
import { pretendLayout } from "@/testing/fake-layout";
import { visit } from "@/testing/fake-navigation";

vi.mock("convex/react", () => import("@/testing/fake-convex"));
vi.mock("next/navigation", () => import("@/testing/fake-navigation"));
vi.mock("@/lib/auth-client", () => import("@/testing/fake-auth-client"));

const CREATE_REPLY = api.feedback.comments.create;
const TEAM_ONLY = { isInternal: true, publication: "internal" } as const;
const WAITING = { isApproved: false, publication: "pending" } as const;

const noteField = () => screen.getByRole("textbox", { name: "Team note" });
const press = (name: RegExp | string) =>
  userEvent.click(screen.getByRole("button", { name }));

/** The server clears the old draft first, and writes the new one much later. */
const suggestionArrives = (aiDraftReply: string) => {
  answerRequest();
  answerRequest({ request: { aiDraftReply, aiDraftReplyGeneratedAt: 99 } });
};

beforeAll(pretendLayout);
beforeEach(() => {
  // Vitest cannot read the files of jsdom.
  vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:shot");
  vi.spyOn(URL, "revokeObjectURL").mockReturnValue();
  resetConvex();
  window.sessionStorage.clear();
  visit("/dashboard/acme/feedback/dark");
});
afterEach(() => {
  act(() => toast.dismiss());
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("a suggested reply that arrives late", () => {
  it("leaves the note that is being written a note", async () => {
    openRequest();
    await press(/^Suggest/);
    await press("Note");
    await userEvent.keyboard("Ada pays us nothing, ");
    suggestionArrives("Thanks for asking!");
    expect(noteField()).toHaveFocus();
    await userEvent.keyboard("promise no date.{Control>}{Enter}{/Control}");
    expect(sentTo(CREATE_REPLY)).toEqual([
      expect.objectContaining({
        body: "Ada pays us nothing, promise no date.",
        isInternal: true,
      }),
    ]);
    await press("Note");
    expect(replyField()).toHaveValue("Thanks for asking!");
  });

  it("does not join a reply that somebody started", async () => {
    openRequest();
    await press(/^Suggest/);
    await userEvent.type(replyField(), "Coming in Oct");
    suggestionArrives("Thanks for asking!");
    expect(replyField()).toHaveValue("Coming in Oct");
  });

  it("fills an empty reply and leaves the focus where it is", async () => {
    openRequest();
    await press(/^Suggest/);
    const elsewhere = screen.getByRole("button", {
      name: "More for this request",
    });
    act(() => elsewhere.focus());
    suggestionArrives("Thanks for asking!");
    expect(replyField()).toHaveValue("Thanks for asking!");
    expect(elsewhere).toHaveFocus();
  });
});

describe("answering a request that only the team sees", () => {
  it.each([WAITING, TEAM_ONLY])(
    "starts as a note while it is $publication",
    async (request) => {
      openRequest({ request });
      await userEvent.type(noteField(), "The third refund he fishes for");
      await press("Add note");
      expect(sentTo(CREATE_REPLY)).toEqual([
        expect.objectContaining({ isInternal: true }),
      ]);
      await waitFor(() => expect(noteField()).toHaveValue(""));
    }
  );

  it("keeps a picture on the note it was added to", async () => {
    answer(api.storage.generateUploadUrl, "https://upload.example.com");
    answer(api.storage.getStorageUrl, "https://storage.example.com/1.png");
    vi.stubGlobal("fetch", async () => Response.json({ storageId: "1" }));
    openRequest({ request: WAITING });
    await userEvent.upload(
      screen.getByLabelText("Attach files", { selector: "input" }),
      new File(["png"], "refund.png", { type: "image/png" })
    );
    await press("Add note");
    expect(sentTo(CREATE_REPLY)).toEqual([
      expect.objectContaining({
        attachments: ["https://storage.example.com/1.png"],
        isInternal: true,
      }),
    ]);
  });

  it("says when a reply to it goes public", async () => {
    openRequest({ request: WAITING });
    await press("Note");
    expect(replyField()).toHaveAccessibleDescription(
      "Goes public once this request is approved."
    );
    cleanup();
    openRequest({ request: TEAM_ONLY });
    await press("Note");
    expect(replyField()).toHaveAccessibleDescription(
      "Goes public if this request is shown to everyone."
    );
  });

  it("stays a note when somebody approves the request meanwhile", async () => {
    openRequest({ request: WAITING });
    act(() => noteField().focus());
    answerRequest();
    expect(noteField()).toHaveFocus();
    await userEvent.keyboard("Ask Jonas");
    expect(noteField()).toHaveValue("Ask Jonas");
    cleanup();
    openRequest();
    expect(noteField()).toHaveValue("Ask Jonas");
  });

  it("stays a reply when somebody hides the request meanwhile", async () => {
    openRequest();
    await userEvent.type(replyField(), "Coming");
    answerRequest({ request: TEAM_ONLY });
    expect(replyField()).toHaveValue("Coming");
  });

  it("opens the reply that was started before", async () => {
    openRequest();
    await userEvent.type(replyField(), "Coming in October");
    cleanup();
    openRequest({ request: WAITING });
    expect(replyField()).toHaveValue("Coming in October");
  });

  it("keeps to the reply that is open while a note is stored", async () => {
    const finish = answerLater(CREATE_REPLY);
    openRequest({ request: WAITING });
    await userEvent.type(noteField(), "Ask Jonas");
    await press("Add note");
    await press("Note");
    await finish(toId("comments", "c1"));
    expect(replyField()).toHaveValue("");
  });
});

describe("showing a request to everyone", () => {
  it("says beside Approve how many replies go public with it", () => {
    openRequest({ request: { ...WAITING, commentCount: 2, noteCount: 1 } });
    expect(
      screen.getByText(/Its 2 replies go public too once you approve it\./)
    ).toBeVisible();
    cleanup();
    openRequest({ request: { ...WAITING, commentCount: 2 }, role: "member" });
    expect(screen.queryByText(/go public too/)).toBeNull();
  });

  it("says so in both menus that change who can see it", async () => {
    openRequest({ request: { ...TEAM_ONLY, commentCount: 1 } });
    const choice = { name: "Everyone Its 1 reply goes public too" };
    await press(/^Visible to/);
    expect(await screen.findByRole("menuitemradio", choice)).toBeVisible();
    await userEvent.keyboard("{Escape}");
    const menu = await openMenu();
    await userEvent.click(
      menu.getByRole("menuitem", { name: "Who can see it" })
    );
    expect(await screen.findByRole("menuitemradio", choice)).toBeVisible();
  });

  it("says nothing about replies that are public already", async () => {
    openRequest({ request: { commentCount: 1 } });
    await press(/^Visible to/);
    const menu = within(await screen.findByRole("menu"));
    expect(menu.getByRole("menuitemradio", { name: "Everyone" })).toBeVisible();
  });

  it("never says that they go public in a private workspace", async () => {
    openRequest({ isPublic: false, request: { ...WAITING, commentCount: 2 } });
    expect(
      screen.getByText("Waiting for approval. Only your team sees it.")
    ).toBeVisible();
    await press("Note");
    expect(replyField()).toHaveAccessibleDescription(
      "Only your team sees this request."
    );
    await press(/^Visible to/);
    const choice = { name: "Everyone" };
    expect(await screen.findByRole("menuitemradio", choice)).toBeVisible();
    await userEvent.keyboard("{Escape}");
    const menu = await openMenu();
    await userEvent.click(
      menu.getByRole("menuitem", { name: "Who can see it" })
    );
    expect(await screen.findByRole("menuitemradio", choice)).toBeVisible();
  });
});
