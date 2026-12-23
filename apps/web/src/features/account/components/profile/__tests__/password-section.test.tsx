import { render, screen } from "@testing-library/react";
import type { UserEvent } from "@testing-library/user-event";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/auth-client", () => import("@/testing/fake-auth-client"));
vi.mock("@ctrl-ui/react/ui/toast", () => ({
  toast: { error: vi.fn(), success: vi.fn() },
}));

import { toast } from "@ctrl-ui/react/ui/toast";
import { PasswordSection } from "@/features/account/components/profile/password-section";
import {
  authClient,
  refused,
  resetAuthClient,
} from "@/testing/fake-auth-client";

const EMAIL = "sam@acme.test";

const signInWith = (...providerIds: string[]) =>
  authClient.listAccounts.mockResolvedValue({
    data: providerIds.map((providerId) => ({ providerId })),
    error: null,
  });

const fillForm = async (user: UserEvent) => {
  await user.type(
    await screen.findByLabelText("Current password"),
    "oldpassword1"
  );
  await user.type(screen.getByLabelText("New password"), "newpassword1");
  await user.type(
    screen.getByLabelText("Confirm new password"),
    "newpassword1"
  );
  await user.click(screen.getByRole("button", { name: "Update password" }));
};

beforeEach(() => {
  vi.clearAllMocks();
  resetAuthClient();
});

describe("an account with a password", () => {
  it("shows the fields once asked to, and puts them away again", async () => {
    const user = userEvent.setup();
    signInWith("credential", "github");
    render(<PasswordSection defaultOpen={false} email={EMAIL} />);

    await user.click(
      await screen.findByRole("button", { name: "Change password" })
    );
    expect(screen.getByLabelText("Current password")).toBeVisible();

    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByLabelText("Current password")).toBeNull();
  });

  it("is open at once for a link that leads to it", async () => {
    signInWith("credential");
    render(<PasswordSection defaultOpen email={EMAIL} />);
    expect(await screen.findByLabelText("Current password")).toBeVisible();
  });

  it("sends both passwords, confirms and closes", async () => {
    const user = userEvent.setup();
    signInWith("credential");
    render(<PasswordSection defaultOpen email={EMAIL} />);
    await fillForm(user);

    expect(authClient.changePassword).toHaveBeenCalledWith({
      currentPassword: "oldpassword1",
      newPassword: "newpassword1",
    });
    expect(toast.success).toHaveBeenCalledWith("Password updated");
    expect(screen.queryByLabelText("Current password")).toBeNull();
  });

  it("says why the change was refused and keeps what was typed", async () => {
    const user = userEvent.setup();
    signInWith("credential");
    authClient.changePassword.mockResolvedValue(
      refused({ message: "Invalid password" })
    );
    render(<PasswordSection defaultOpen email={EMAIL} />);
    await fillForm(user);

    expect(toast.error).toHaveBeenCalledWith("Invalid password");
    expect(toast.success).not.toHaveBeenCalled();
    expect(screen.getByLabelText("New password")).toHaveValue("newpassword1");
  });

  it("does not send two new passwords that differ", async () => {
    const user = userEvent.setup();
    signInWith("credential");
    render(<PasswordSection defaultOpen email={EMAIL} />);
    await user.type(
      await screen.findByLabelText("Current password"),
      "oldpassword1"
    );
    await user.type(screen.getByLabelText("New password"), "newpassword1");
    await user.type(screen.getByLabelText("Confirm new password"), "other");
    await user.click(screen.getByRole("button", { name: "Update password" }));

    expect(await screen.findByText("Passwords don’t match")).toBeVisible();
    expect(authClient.changePassword).not.toHaveBeenCalled();
  });

  it("falls back to a plain sentence when the request fails", async () => {
    const user = userEvent.setup();
    signInWith("credential");
    authClient.changePassword.mockRejectedValue(
      new TypeError("Failed to fetch")
    );
    render(<PasswordSection defaultOpen email={EMAIL} />);
    await fillForm(user);

    expect(toast.error).toHaveBeenCalledWith(
      "Couldn’t update your password. Try again."
    );
  });

  it("shows one password at a time", async () => {
    const user = userEvent.setup();
    signInWith("credential");
    render(<PasswordSection defaultOpen email={EMAIL} />);

    await user.click(
      await screen.findByRole("button", { name: "Show new password" })
    );
    expect(screen.getByLabelText("New password")).toHaveAttribute(
      "type",
      "text"
    );
    expect(screen.getByLabelText("Current password")).toHaveAttribute(
      "type",
      "password"
    );
    expect(
      screen.getByRole("button", { name: "Hide new password" })
    ).toBeVisible();
  });
});

it("offers a social-only account a link instead of asking for a password it never had", async () => {
  const user = userEvent.setup();
  window.history.replaceState(null, "", "/dashboard/account");
  signInWith("google");
  render(<PasswordSection defaultOpen email={EMAIL} />);

  await user.click(
    await screen.findByRole("button", {
      name: "Email me a link to set a password",
    })
  );

  expect(screen.queryByLabelText("Current password")).toBeNull();
  expect(authClient.requestPasswordReset).toHaveBeenCalledWith({
    email: EMAIL,
    redirectTo:
      "/auth/reset-password?email=sam%40acme.test&redirect=%2Fdashboard%2Faccount",
  });
  expect(
    await screen.findByText(`Check ${EMAIL} for a link to set your password.`)
  ).toBeVisible();
});
