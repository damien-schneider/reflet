import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { ConversationRows } from "@/features/support/components/desk/conversation-rows";
import type { CustomerConversation } from "@/features/support/hooks/use-customer-conversations";

const conversations = [
  {
    _id: "c1",
    lastMessageAt: Date.now(),
    lastMessagePreview: "Try it now.",
    status: "awaiting_reply",
    subject: "Broken export",
    userUnreadCount: 1,
  },
  {
    _id: "c2",
    lastMessageAt: Date.now(),
    lastMessagePreview: "Where is my invoice?",
    status: "open",
    userUnreadCount: 0,
  },
] as unknown as CustomerConversation[];

it("tells a new reply from a question that still waits", () => {
  render(
    <ConversationRows
      conversations={conversations}
      target={{ hrefOf: (id) => `/acme/support/${id}` }}
      teamName="Acme"
    />
  );
  const [answered, waiting] = within(
    screen.getByRole("list", { name: "Your conversations" })
  ).getAllByRole("listitem");
  expect(answered).toHaveTextContent("New reply");
  expect(waiting).toHaveTextContent("Waiting for Acme");
  expect(screen.getByRole("link", { name: "Broken export" })).toHaveAttribute(
    "href",
    "/acme/support/c1"
  );
  expect(
    screen.getByRole("link", { name: "Where is my invoice?" })
  ).toBeInTheDocument();
});

it("opens in place inside a panel", async () => {
  const onOpen = vi.fn();
  render(
    <ConversationRows
      conversations={conversations}
      target={{ onOpen }}
      teamName="Acme"
    />
  );
  await userEvent.click(screen.getByRole("button", { name: "Broken export" }));
  expect(onOpen).toHaveBeenCalledWith("c1");
});
