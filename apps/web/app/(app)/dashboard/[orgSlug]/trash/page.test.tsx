import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type React from "react";
import { afterEach, expect, test, vi } from "vitest";
import { toId } from "@/lib/convex-helpers";

const organizationId = toId("organizations", "org-1");
const trashedId = toId("feedback", "feedback-1");

const mockUseQuery = vi.fn();
const mockDeleteForever = vi.fn(async () => null);
const mockRestore = vi.fn(async () => true);

vi.mock("convex/react", () => ({
  useMutation: (name: string) =>
    name === "trash.permanentlyDelete" ? mockDeleteForever : mockRestore,
  useQuery: (...args: unknown[]) => mockUseQuery(...args),
}));

vi.mock("@reflet/backend/convex/_generated/api", () => ({
  api: {
    feedback: {
      actions: { restore: "actions.restore" },
      trash: {
        listDeleted: "trash.listDeleted",
        permanentlyDelete: "trash.permanentlyDelete",
      },
    },
    organizations: { queries: { getBySlug: "organizations.getBySlug" } },
  },
}));

vi.mock("react", async () => {
  const actual = await vi.importActual<typeof React>("react");
  return { ...actual, use: () => ({ orgSlug: "acme" }) };
});

import TrashPage from "./page";

const respondAs = (role: "admin" | "member") => (query: unknown) => {
  if (query === "organizations.getBySlug") {
    return { _id: organizationId, name: "Acme", role, slug: "acme" };
  }
  if (query === "trash.listDeleted") {
    return role === "admin"
      ? [
          {
            _id: trashedId,
            daysRemaining: 12,
            deletedAt: Date.now() - 86_400_000,
            title: "Dark mode",
          },
        ]
      : [];
  }
};

afterEach(() => {
  vi.clearAllMocks();
});

test("a member is told the trash is admin-only instead of seeing it empty", () => {
  mockUseQuery.mockImplementation(respondAs("member"));

  render(<TrashPage params={Promise.resolve({ orgSlug: "acme" })} />);

  expect(screen.getByText("Only admins can open the trash")).toBeVisible();
  expect(screen.queryByText("Trash is empty")).toBeNull();
});

test("an admin deletes trashed feedback for good only after confirming", async () => {
  mockUseQuery.mockImplementation(respondAs("admin"));
  const user = userEvent.setup();

  render(<TrashPage params={Promise.resolve({ orgSlug: "acme" })} />);

  await user.click(
    screen.getByRole("button", { name: "Delete Dark mode forever" })
  );
  expect(mockDeleteForever).not.toHaveBeenCalled();

  const dialog = await screen.findByRole("alertdialog");
  await user.click(
    within(dialog).getByRole("button", { name: "Delete forever" })
  );

  await waitFor(() => {
    expect(mockDeleteForever).toHaveBeenCalledWith({ id: trashedId });
  });
});
