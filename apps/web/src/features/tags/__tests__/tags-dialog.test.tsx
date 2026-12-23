import { Toaster, toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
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
import { tag, workspace } from "@/features/feedback/testing/requests";
import { TagsDialog } from "@/features/tags/tags-dialog";
import { answer, refuse, resetConvex, sentTo } from "@/testing/fake-convex";
import { pretendLayout } from "@/testing/fake-layout";

vi.mock("convex/react", () => import("@/testing/fake-convex"));

const CREATE = api.organizations.tag_manager_actions.create;
const UPDATE = api.organizations.tag_manager_actions.update;
const REMOVE = api.organizations.tag_manager_actions.remove;

const showTags = (isAdmin = true) => {
  const { id } = workspace();
  answer(api.feedback.tags.list, [tag("t1", "Reports")]);
  render(
    <>
      <TagsDialog onOpenChange={vi.fn()} open workspace={{ id, isAdmin }} />
      <Toaster />
    </>
  );
};

beforeAll(pretendLayout);
beforeEach(resetConvex);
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
    refuse(CREATE);
    await userEvent.click(screen.getByRole("button", { name: "New tag" }));
    await userEvent.type(
      screen.getByRole("textbox", { name: "Name" }),
      "Billing{Enter}"
    );
    expect(
      await screen.findByText("Couldn’t save the tag. Try again.")
    ).toBeVisible();
    expect(screen.getByRole("textbox", { name: "Name" })).toHaveValue(
      "Billing"
    );
  });

  it("leaves alone what a teammate changes while it is open", async () => {
    showTags();
    await userEvent.click(screen.getByRole("button", { name: /Reports/ }));
    await userEvent.type(screen.getByRole("textbox", { name: "Name" }), "!");
    answer(api.feedback.tags.list, [
      { ...tag("t1", "Reports"), description: "Charts and exports" },
    ]);
    expect(
      screen.getByRole("textbox", { name: "What belongs here" })
    ).toHaveValue("Charts and exports");
    await userEvent.click(screen.getByRole("button", { name: "Save tag" }));
    expect(sentTo(UPDATE)).toEqual([
      expect.objectContaining({
        description: "Charts and exports",
        name: "Reports!",
      }),
    ]);
  });

  it("takes the icon off", async () => {
    showTags();
    answer(api.feedback.tags.list, [{ ...tag("t1", "Reports"), icon: "🔥" }]);
    await userEvent.click(screen.getByRole("button", { name: /Reports/ }));
    await userEvent.click(
      screen.getByRole("button", { name: "Change icon, current 🔥" })
    );
    await userEvent.click(
      await screen.findByRole("button", { name: "Remove icon" })
    );
    await userEvent.click(screen.getByRole("button", { name: "Save tag" }));
    expect(sentTo(UPDATE)).toEqual([expect.objectContaining({ icon: null })]);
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
