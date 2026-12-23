import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { RowActions } from "@/features/inbox/components/list/rows/row-actions";
import { inboxRow } from "@/features/inbox/lib/__tests__/inbox.fixtures";
import type { InboxRow } from "@/features/inbox/lib/inbox-types";

const SOFIA = { email: "sofia@northwind.com", name: "Sofia Klein" };

const renderActions = (fields: Partial<InboxRow> = {}) => {
  const actions = {
    assign: vi.fn(),
    close: vi.fn(),
    copyLink: vi.fn(),
    markUnread: vi.fn(),
    reopen: vi.fn(),
  };
  const row = inboxRow("c1", { user: SOFIA, ...fields });
  render(<RowActions actions={actions} row={row} viewerId="me" />);
  return { actions, row };
};

const openMenu = async () => {
  await userEvent.click(
    screen.getByRole("button", { name: "More for Sofia Klein" })
  );
  await screen.findByRole("menu");
};

describe("RowActions", () => {
  it("closes an open conversation from the list", async () => {
    const { actions, row } = renderActions();
    await userEvent.click(
      screen.getByRole("button", {
        name: "Close the conversation with Sofia Klein",
      })
    );
    expect(actions.close).toHaveBeenCalledWith(row);
  });

  it("offers reopen, and nothing else to change, once it is closed", async () => {
    const { actions, row } = renderActions({ status: "resolved" });
    await userEvent.click(
      screen.getByRole("button", {
        name: "Reopen the conversation with Sofia Klein",
      })
    );
    expect(actions.reopen).toHaveBeenCalledWith(row);
    await openMenu();
    expect(
      screen.getAllByRole("menuitem").map((item) => item.textContent)
    ).toEqual(["Copy link", "Reopen conversation"]);
  });

  it("takes a conversation nobody has", async () => {
    const { actions, row } = renderActions();
    await openMenu();
    await userEvent.click(
      screen.getByRole("menuitem", { name: "Assign to me" })
    );
    expect(actions.assign).toHaveBeenCalledWith(row._id, "me");
  });

  it("does not offer what is already so", async () => {
    renderActions({ adminUnreadCount: 2, assignedTo: "me" });
    await openMenu();
    expect(screen.queryByRole("menuitem", { name: "Assign to me" })).toBeNull();
    expect(
      screen.queryByRole("menuitem", { name: "Mark as unread" })
    ).toBeNull();
  });
});
