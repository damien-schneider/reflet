import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ConversationHeader } from "@/features/inbox/components/conversation/header/conversation-header";
import { inboxConversation } from "@/features/inbox/lib/__tests__/inbox.fixtures";
import type { InboxConversation } from "@/features/inbox/lib/inbox-types";

const renderHeader = (fields: Partial<InboxConversation>) => {
  const onClose = vi.fn();
  const onReopen = vi.fn();
  const header = (shown: Partial<InboxConversation>) => (
    <ConversationHeader
      assigneeMenu={null}
      card={<p>What we know</p>}
      conversation={inboxConversation("c1", shown)}
      menu={null}
      onClose={onClose}
      onReopen={onReopen}
    />
  );
  const { rerender } = render(header(fields));
  const change = (next: Partial<InboxConversation>) => rerender(header(next));
  return { change, onClose, onReopen };
};

describe("ConversationHeader", () => {
  it("closes an open conversation", async () => {
    const { onClose } = renderHeader({ status: "open" });
    await userEvent.click(
      screen.getByRole("button", { name: "Close conversation" })
    );
    expect(onClose).toHaveBeenCalledOnce();
    expect(screen.queryByRole("button", { name: "Reopen" })).toBeNull();
  });

  it("offers to reopen once it is closed", async () => {
    const { onReopen } = renderHeader({ status: "closed" });
    expect(
      screen.queryByRole("button", { name: "Close conversation" })
    ).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Reopen" }));
    expect(onReopen).toHaveBeenCalledOnce();
  });

  it("keeps the focus where Close turns into Reopen, and back", async () => {
    const { change } = renderHeader({ status: "open" });
    await userEvent.click(
      screen.getByRole("button", { name: "Close conversation" })
    );
    change({ status: "closed" });
    expect(screen.getByRole("button", { name: "Reopen" })).toHaveFocus();
    change({ status: "open" });
    expect(
      screen.getByRole("button", { name: "Close conversation" })
    ).toHaveFocus();
  });

  it("names a guest by their email", () => {
    renderHeader({
      guestEmail: "visitor@example.com",
      guestId: "guest_1",
      user: { email: "visitor@example.com" },
    });
    expect(
      screen.getByRole("heading", {
        name: "Conversation with visitor@example.com",
      })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "About visitor@example.com" })
    ).toBeVisible();
  });
});
