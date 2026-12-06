import { render, screen } from "@testing-library/react";
import type React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { toId } from "@/lib/convex-helpers";

const mockUseQuery = vi.fn();

vi.mock("convex/react", () => ({
  useMutation: () => vi.fn(),
  useQuery: (...args: unknown[]) => mockUseQuery(...args),
}));

vi.mock("@reflet/backend/convex/_generated/api", () => ({
  api: {
    feedback: { api_admin: { getApiKeys: "api_admin.getApiKeys" } },
    organizations: { queries: { getBySlug: "organizations.getBySlug" } },
    support: { settings: { update: "support.settings.update" } },
    widget: {
      admin: { create: "widget.create", list: "widget.list" },
    },
  },
}));

vi.mock("@/features/in-app/components/feedback-collector-card", () => ({
  FeedbackCollectorCard: () => null,
}));

vi.mock("react", async () => {
  const actual = await vi.importActual<typeof React>("react");
  return { ...actual, use: () => ({ orgSlug: "acme" }) };
});

import WidgetsPage from "./page";

const renderAs = (role: "admin" | "member", supportEnabled = true) => {
  mockUseQuery.mockImplementation((query: string, args: unknown) => {
    if (args === "skip") {
      return;
    }
    if (query === "organizations.getBySlug") {
      return {
        _id: toId("organizations", "org-1"),
        name: "Acme",
        role,
        supportEnabled,
      };
    }
    return [];
  });
  render(<WidgetsPage params={Promise.resolve({ orgSlug: "acme" })} />);
};

describe("In-app page live chat section", () => {
  afterEach(() => {
    mockUseQuery.mockReset();
  });

  it("offers admins to add a live chat", async () => {
    renderAs("admin");

    expect(await screen.findByText("No live chat yet")).toBeInTheDocument();
    expect(screen.getByText("Add live chat")).toBeInTheDocument();
  });

  it("tells admins their live chats are hidden while support is off", async () => {
    renderAs("admin", false);

    expect(await screen.findByText("Support is off")).toBeInTheDocument();
    expect(screen.getByText("Turn on support")).toBeInTheDocument();
  });

  it("tells members why they cannot add a live chat instead of offering one", async () => {
    renderAs("member");

    expect(
      await screen.findByText("Only admins can manage live chat")
    ).toBeInTheDocument();
    expect(screen.queryByText("Add live chat")).not.toBeInTheDocument();
    expect(screen.queryByText("No live chat yet")).not.toBeInTheDocument();
  });
});
