import { render, screen } from "@testing-library/react";
import type { UserEvent } from "@testing-library/user-event";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

const auth = vi.hoisted(() => ({
  changePassword: vi.fn(),
  listAccounts: vi.fn(),
  requestPasswordReset: vi.fn(),
}));
vi.mock("@/lib/auth-client", () => ({ authClient: auth }));
vi.mock("@ctrl-ui/react/ui/toast", () => ({
  toast: { error: vi.fn(), success: vi.fn() },
}));

import { toast } from "@ctrl-ui/react/ui/toast";
import { PasswordSection } from "@/features/account/components/profile/password-section";

const EMAIL = "sam@acme.test";

const signInWith = (...providerIds: string[]) =>
  auth.listAccounts.mockResolvedValue({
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

afterEach(() => {
  vi.clearAllMocks();
});

describe("an account with a password", () => {
  it("shows the fields once asked to, and puts them away again", async () => {
    const user = userEvent.setup();
    signInWith("credential", "github");
    render(<PasswordSection email={EMAIL} isOpenAtFirst={false} />);

    await user.click(
      await screen.findByRole("button", { name: "Change password" })
    );
    expect(screen.getByLabelText("Current password")).toBeVisible();

    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByLabelText("Current password")).toBeNull();
  });

  it("is open at once for a link that leads to it", async () => {
    signInWith("credential");
    render(<PasswordSection email={EMAIL} isOpenAtFirst />);
    expect(await screen.findByLabelText("Current password")).toBeVisible();
  });

  it("sends both passwords, confirms and closes", async () => {
    const user = userEvent.setup();
    signInWith("credential");
    auth.changePassword.mockResolvedValue({ data: {}, error: null });
    render(<PasswordSection email={EMAIL} isOpenAtFirst />);
    await fillForm(user);

    expect(auth.changePassword).toHaveBeenCalledWith({
      currentPassword: "oldpassword1",
      newPassword: "newpassword1",
    });
    expect(toast.success).toHaveBeenCalledWith("Password updated");
    expect(screen.queryByLabelText("Current password")).toBeNull();
  });

  it("says why the change was refused and keeps what was typed", async () => {
    const user = userEvent.setup();
    signInWith("credential");
    auth.changePassword.mockResolvedValue({
      data: null,
      error: { message: "Invalid password" },
    });
    render(<PasswordSection email={EMAIL} isOpenAtFirst />);
    await fillForm(user);

    expect(toast.error).toHaveBeenCalledWith("Invalid password");
    expect(toast.success).not.toHaveBeenCalled();
    expect(screen.getByLabelText("New password")).toHaveValue("newpassword1");
  });

  it("does not send two new passwords that differ", async () => {
    const user = userEvent.setup();
    signInWith("credential");
    render(<PasswordSection email={EMAIL} isOpenAtFirst />);
    await user.type(
      await screen.findByLabelText("Current password"),
      "oldpassword1"
    );
    await user.type(screen.getByLabelText("New password"), "newpassword1");
    await user.type(screen.getByLabelText("Confirm new password"), "other");
    await user.click(screen.getByRole("button", { name: "Update password" }));

    expect(await screen.findByText("Passwords don’t match")).toBeVisible();
    expect(auth.changePassword).not.toHaveBeenCalled();
  });

  it("falls back to a plain sentence when the request fails", async () => {
    const user = userEvent.setup();
    signInWith("credential");
    auth.changePassword.mockRejectedValue(new TypeError("Failed to fetch"));
    render(<PasswordSection email={EMAIL} isOpenAtFirst />);
    await fillForm(user);

    expect(toast.error).toHaveBeenCalledWith(
      "Couldn’t update your password. Try again."
    );
  });

  it("shows one password at a time", async () => {
    const user = userEvent.setup();
    signInWith("credential");
    render(<PasswordSection email={EMAIL} isOpenAtFirst />);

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
  signInWith("google");
  auth.requestPasswordReset.mockResolvedValue({ data: {}, error: null });
  render(<PasswordSection email={EMAIL} isOpenAtFirst />);

  await user.click(
    await screen.findByRole("button", {
      name: "Email me a link to set a password",
    })
  );

  expect(screen.queryByLabelText("Current password")).toBeNull();
  expect(auth.requestPasswordReset).toHaveBeenCalledWith({
    email: EMAIL,
    redirectTo: "/auth/reset-password",
  });
  expect(
    await screen.findByText(`Check ${EMAIL} for a link to set your password.`)
  ).toBeVisible();
});
