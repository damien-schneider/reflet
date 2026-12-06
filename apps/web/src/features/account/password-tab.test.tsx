import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

const mockListAccounts = vi.fn();
const mockRequestPasswordReset = vi.fn();

vi.mock("@/lib/auth-client", () => ({
  authClient: {
    listAccounts: () => mockListAccounts(),
    requestPasswordReset: (input: unknown) => mockRequestPasswordReset(input),
  },
}));

vi.mock("@ctrl-ui/react/ui/toast", () => ({
  toast: { error: vi.fn(), success: vi.fn() },
}));

vi.mock("@/features/account/password-section", () => ({
  PasswordSection: () => <p>Change password form</p>,
}));

import { PasswordTab } from "./password-tab";

afterEach(() => {
  vi.clearAllMocks();
});

const renderTab = () =>
  render(
    <PasswordTab
      email="sam@acme.test"
      isLoading={false}
      setIsLoading={vi.fn()}
    />
  );

describe("PasswordTab", () => {
  it("shows the change-password form when the account has a password", async () => {
    mockListAccounts.mockResolvedValue({
      data: [{ providerId: "credential" }, { providerId: "github" }],
      error: null,
    });

    renderTab();

    expect(await screen.findByText("Change password form")).toBeVisible();
  });

  it("offers a social-only account a link to set a password instead of asking for one it never had", async () => {
    const user = userEvent.setup();
    mockListAccounts.mockResolvedValue({
      data: [{ providerId: "google" }],
      error: null,
    });
    mockRequestPasswordReset.mockResolvedValue({
      data: { status: true },
      error: null,
    });

    renderTab();

    await user.click(
      await screen.findByRole("button", {
        name: "Email me a link to set a password",
      })
    );

    expect(screen.queryByText("Change password form")).toBeNull();
    expect(mockRequestPasswordReset).toHaveBeenCalledWith({
      email: "sam@acme.test",
      redirectTo: "/auth/reset-password",
    });
    expect(
      await screen.findByText(
        "Check sam@acme.test for a link to set your password."
      )
    ).toBeVisible();
  });
});
