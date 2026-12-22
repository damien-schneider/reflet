import { Toaster, toast } from "@ctrl-ui/react/ui/toast";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  answerQuery,
  resetServer,
  sentTo,
} from "@/features/feedback/testing/fakes/server";
import { answerWorkspace } from "@/features/feedback/testing/fakes/workspace-server";
import { customer } from "@/features/feedback/testing/people";
import { DAY, NOW } from "@/features/feedback/testing/requests";
import { TrashPage } from "@/features/feedback/trash/trash-page";
import type { TrashedRequest } from "@/features/feedback/trash/use-trash-actions";
import { toId } from "@/lib/convex-helpers";

vi.mock(
  "convex/react",
  async () =>
    (await import("@/features/feedback/testing/fakes/server")).convexReact
);
vi.mock(
  "next/navigation",
  async () =>
    (await import("@/features/feedback/testing/fakes/navigation"))
      .nextNavigation
);

const deleted = (
  id: string,
  change: Partial<TrashedRequest> = {}
): TrashedRequest => ({
  _creationTime: NOW,
  _id: toId("feedback", id),
  author: customer(),
  createdAt: NOW - 9 * DAY,
  daysRemaining: 12,
  deletedAt: NOW - DAY,
  description: "",
  excerpt: "",
  publication: "approved",
  tags: [],
  title: "Export the audit log",
  voteCount: 3,
  ...change,
});

const showTrash = (
  requests: TrashedRequest[],
  role: "admin" | "member" = "admin"
) => {
  answerWorkspace({ role });
  answerQuery("feedback/trash:listDeleted", () => requests);
  render(
    <>
      <TrashPage slug="acme" />
      <Toaster />
    </>
  );
};

const rowOf = (title: string) => {
  const row = screen
    .getAllByRole("listitem")
    .find((item) => within(item).queryByText(title));
  if (!row) {
    throw new Error(`There is no row for ${title}`);
  }
  return within(row);
};

beforeEach(resetServer);

afterEach(() => {
  act(() => toast.dismiss());
});

describe("the trash", () => {
  it("puts a request back, with a way to change your mind", async () => {
    showTrash([deleted("audit")]);
    await userEvent.click(
      rowOf("Export the audit log").getByRole("button", { name: /Restore/ })
    );
    expect(sentTo("feedback/actions:restore")).toEqual([{ id: "audit" }]);
    expect(
      await screen.findByText(
        "“Export the audit log” is back in your requests."
      )
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Undo" }));
    await waitFor(() =>
      expect(sentTo("feedback/actions:remove")).toEqual([{ id: "audit" }])
    );
  });

  it("sends a rejected request back to the review", async () => {
    showTrash([deleted("audit", { publication: "rejected" })]);
    await userEvent.click(screen.getByRole("button", { name: /Restore/ }));
    expect(
      await screen.findByText("“Export the audit log” waits for review again.")
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Undo" }));
    await waitFor(() =>
      expect(sentTo("feedback/publication:setState")).toEqual([
        { feedbackId: "audit", state: "rejected" },
      ])
    );
  });

  it("only deletes forever after a second question", async () => {
    showTrash([deleted("audit")]);
    await userEvent.click(
      screen.getByRole("button", { name: /^Delete .*forever/ })
    );
    const dialog = await screen.findByRole("alertdialog", {
      name: "Delete “Export the audit log” forever?",
    });
    expect(sentTo("feedback/trash:permanentlyDelete")).toEqual([]);
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Delete forever" })
    );
    expect(sentTo("feedback/trash:permanentlyDelete")).toEqual([
      { id: "audit" },
    ]);
  });

  it("can be searched once it is long", async () => {
    const others = Array.from({ length: 7 }, (_, index) =>
      deleted(`r${index}`, { title: `Request ${index}` })
    );
    showTrash([deleted("audit"), ...others]);
    await userEvent.type(
      screen.getByRole("searchbox", { name: "Search the trash" }),
      "audit"
    );
    const list = screen.getByRole("list", { name: "Deleted requests" });
    expect(within(list).getAllByRole("listitem")).toHaveLength(1);
    await userEvent.type(screen.getByRole("searchbox"), " nothing");
    expect(screen.getByText("Nothing in the trash matches")).toBeVisible();
  });

  it("says so when it is empty", () => {
    showTrash([]);
    expect(screen.getByText("The trash is empty")).toBeVisible();
  });

  it("tells a member who can help", () => {
    showTrash([deleted("audit")], "member");
    expect(screen.getByText("Only admins can open the trash")).toBeVisible();
    expect(screen.queryByText("Export the audit log")).toBeNull();
  });
});
