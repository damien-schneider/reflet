import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import { SupportDesk } from "@/features/support/components/desk/support-desk";

const world = vi.hoisted(() => ({ conversations: undefined as unknown }));

vi.mock("@/features/support/hooks/use-customer-conversations", () => ({
  useCustomerConversations: () => ({ conversations: world.conversations }),
}));
vi.mock("@/features/support/hooks/use-thread", () => ({
  useThread: () => ({
    conversation: { organizationId: "org_1", subject: "Broken export" },
    messages: [],
  }),
}));
vi.mock("@/features/support/components/desk/contact-form", () => ({
  ContactForm: () => <p>Contact form</p>,
}));
vi.mock("@/features/support/components/thread/message-thread", () => ({
  MessageThread: ({ team }: { team: { name: string } }) => (
    <p>Thread with {team.name}</p>
  ),
}));

const renderDesk = () =>
  render(
    <SupportDesk
      account="maya@acme.example"
      team={{ _id: "org_1" as Id<"organizations">, name: "Reflet", slug: "r" }}
    />
  );

beforeEach(() => {
  world.conversations = undefined;
});

it("waits until it knows whether there is something to read", () => {
  renderDesk();
  expect(screen.getByRole("status")).toHaveTextContent(
    "Loading your conversations"
  );
});

it("starts on the form when nobody wrote before", () => {
  world.conversations = [];
  renderDesk();
  expect(screen.getByText("Contact form")).toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: "All conversations" })
  ).not.toBeInTheDocument();
});

it("goes from the list to a conversation, and back", async () => {
  world.conversations = [
    {
      _id: "c1",
      lastMessageAt: Date.now(),
      status: "open",
      subject: "Broken export",
      userUnreadCount: 0,
    },
  ];
  renderDesk();
  await userEvent.click(screen.getByRole("button", { name: "New message" }));
  expect(screen.getByText("Contact form")).toBeInTheDocument();
  await userEvent.click(
    screen.getByRole("button", { name: "All conversations" })
  );
  await userEvent.click(screen.getByRole("button", { name: "Broken export" }));
  expect(screen.getByText("Thread with Reflet support")).toBeInTheDocument();
  await userEvent.click(
    screen.getByRole("button", { name: "All conversations" })
  );
  expect(
    screen.getByRole("list", { name: "Your conversations" })
  ).toBeInTheDocument();
});
