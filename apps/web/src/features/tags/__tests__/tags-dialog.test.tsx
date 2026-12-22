import { Toaster, toast } from "@ctrl-ui/react/ui/toast";
import { act, render, screen, within } from "@testing-library/react";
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
import { pretendLayout } from "@/features/feedback/testing/fakes/layout";
import {
  answerMutation,
  answerQuery,
  resetServer,
  sentTo,
} from "@/features/feedback/testing/fakes/server";
import { tag, workspace } from "@/features/feedback/testing/requests";
import { TagsDialog } from "@/features/tags/tags-dialog";

vi.mock(
  "convex/react",
  async () =>
    (await import("@/features/feedback/testing/fakes/server")).convexReact
);

const CREATE = "organizations/tag_manager_actions:create";
const REMOVE = "organizations/tag_manager_actions:remove";

const showTags = (isAdmin = true) => {
  const { id } = workspace();
  answerQuery("feedback/tags:list", () => [tag("t1", "Reports")]);
  render(
    <>
      <TagsDialog onOpenChange={vi.fn()} open workspace={{ id, isAdmin }} />
      <Toaster />
    </>
  );
};

beforeAll(pretendLayout);
beforeEach(resetServer);
afterEach(() => {
  act(() => toast.dismiss());
});

describe("the tags of a workspace", () => {
  it("adds one with a meaning Reflet can read", async () => {
    showTags();
    await userEvent.click(screen.getByRole("button", { name: "New tag" }));
    await userEvent.type(
      screen.getByRole("textbox", { name: "Name" }),
      " Billing "
    );
    await userEvent.type(
      screen.getByRole("textbox", { name: "What belongs here" }),
      "Invoices"
    );
    await userEvent.click(screen.getByRole("button", { name: "Add tag" }));
    expect(sentTo(CREATE)).toEqual([
      expect.objectContaining({
        description: "Invoices",
        isPublic: true,
        name: "Billing",
        organizationId: "org-acme",
      }),
    ]);
    expect(screen.getByRole("heading", { name: "Tags" })).toBeVisible();
  });

  it("does not add a second one with the same name", async () => {
    showTags();
    await userEvent.click(screen.getByRole("button", { name: "New tag" }));
    await userEvent.type(
      screen.getByRole("textbox", { name: "Name" }),
      "reports{Enter}"
    );
    expect(
      screen.getByText("There is a tag with this name already.")
    ).toBeVisible();
    expect(sentTo(CREATE)).toEqual([]);
  });

  it("keeps what was typed when the server refuses", async () => {
    showTags();
    answerMutation(CREATE, () => {
      throw new Error("offline");
    });
    await userEvent.click(screen.getByRole("button", { name: "New tag" }));
    await userEvent.type(
      screen.getByRole("textbox", { name: "Name" }),
      "Billing{Enter}"
    );
    expect(await screen.findByText("Couldn’t save the tag.")).toBeVisible();
    expect(screen.getByRole("textbox", { name: "Name" })).toHaveValue(
      "Billing"
    );
  });

  it("asks before it takes a tag off every request", async () => {
    showTags();
    await userEvent.click(screen.getByRole("button", { name: /Reports/ }));
    await userEvent.click(screen.getByRole("button", { name: "Delete tag" }));
    const dialog = await screen.findByRole("alertdialog", {
      name: "Delete Reports?",
    });
    expect(sentTo(REMOVE)).toEqual([]);
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Delete tag" })
    );
    expect(sentTo(REMOVE)).toEqual([{ id: "t1" }]);
  });
});

describe("the tags for a member", () => {
  it("can be read, not changed", () => {
    showTags(false);
    expect(screen.getByText("Reports")).toBeVisible();
    expect(screen.queryByRole("button", { name: "New tag" })).toBeNull();
    expect(screen.queryByRole("button", { name: /Reports/ })).toBeNull();
  });
});
