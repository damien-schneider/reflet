import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/auth-client", () => import("@/testing/fake-auth-client"));

import { CheckEmail } from "@/features/auth/components/pages/check-email";
import { DeadVerificationLink } from "@/features/auth/components/pages/dead-verification-link";
import { ForgotPassword } from "@/features/auth/components/pages/forgot-password";
import { ResetPassword } from "@/features/auth/components/pages/reset-password";
import {
  authClient,
  refused,
  resetAuthClient,
} from "@/testing/fake-auth-client";

const PORTAL = "/acme/feedback";

beforeEach(resetAuthClient);

describe("CheckEmail", () => {
  it("opens the inbox it knows and waits before it sends again", async () => {
    const user = userEvent.setup();
    render(<CheckEmail email="sam@gmail.com" redirectTo={PORTAL} />);
    expect(screen.getByRole("link", { name: "Open Gmail" })).toHaveAttribute(
      "href",
      expect.stringContaining("mail.google.com")
    );
    await user.click(
      screen.getByRole("button", { name: "Resend verification email" })
    );
    expect(await screen.findByText("Sent to sam@gmail.com")).toBeVisible();
    expect(authClient.sendVerificationEmail).toHaveBeenCalledWith({
      callbackURL:
        "/auth/verify-email?email=sam%40gmail.com&redirect=%2Facme%2Ffeedback",
      email: "sam@gmail.com",
    });
    expect(
      screen.getByRole("button", { name: "Send again in 30 s" })
    ).toHaveAttribute("aria-disabled", "true");
  });

  it("says why a resend was refused instead of claiming it was sent", async () => {
    authClient.sendVerificationEmail.mockResolvedValue(
      refused({ status: 429 })
    );
    const user = userEvent.setup();
    render(<CheckEmail email="sam@acme.test" />);
    await user.click(
      screen.getByRole("button", { name: "Resend verification email" })
    );
    expect(await screen.findByText(/Too many tries/)).toBeVisible();
    expect(screen.queryByText(/^Sent to/)).toBeNull();
  });
});

describe("DeadVerificationLink", () => {
  it("sends a new link that still leads to the page they came for", async () => {
    const user = userEvent.setup();
    render(<DeadVerificationLink email="sam@acme.test" redirectTo={PORTAL} />);
    expect(
      screen.getByRole("heading", { name: "This link no longer works" })
    ).toBeVisible();
    await user.click(
      screen.getByRole("button", { name: "Resend verification email" })
    );
    expect(await screen.findByText("Sent to sam@acme.test")).toBeVisible();
    expect(authClient.sendVerificationEmail).toHaveBeenCalledWith({
      callbackURL:
        "/auth/verify-email?email=sam%40acme.test&redirect=%2Facme%2Ffeedback",
      email: "sam@acme.test",
    });
  });
});

describe("ForgotPassword", () => {
  it("does not say whether the account exists", async () => {
    const user = userEvent.setup();
    render(<ForgotPassword email="sam@acme.test" redirectTo={PORTAL} />);
    expect(screen.getByLabelText("Email")).toHaveValue("sam@acme.test");
    await user.click(screen.getByRole("button", { name: "Send reset link" }));
    expect(
      await screen.findByRole("heading", { name: "Check your inbox" })
    ).toBeVisible();
    expect(screen.getByText(/has an account, a link/)).toBeVisible();
    expect(authClient.requestPasswordReset).toHaveBeenCalledWith({
      email: "sam@acme.test",
      redirectTo:
        "/auth/reset-password?email=sam%40acme.test&redirect=%2Facme%2Ffeedback",
    });
  });
});

describe("ResetPassword", () => {
  const chooseTwice = async (password: string) => {
    const user = userEvent.setup();
    await user.type(screen.getByLabelText("New password"), password);
    await user.type(
      screen.getByLabelText("Confirm password"),
      `${password}{Enter}`
    );
  };

  it("offers a new link when the server refused this one", () => {
    render(<ResetPassword trip={{ redirectTo: PORTAL }} />);
    expect(
      screen.getByRole("link", { name: "Send a new link" })
    ).toHaveAttribute(
      "href",
      "/auth/forgot-password?redirect=%2Facme%2Ffeedback"
    );
  });

  it("changes the password and goes back to where they came from", async () => {
    render(
      <ResetPassword
        token="abc"
        trip={{ email: "sam@acme.test", redirectTo: PORTAL }}
      />
    );
    await chooseTwice("password123");
    await waitFor(() =>
      expect(authClient.resetPassword).toHaveBeenCalledWith({
        newPassword: "password123",
        token: "abc",
      })
    );
    expect(
      await screen.findByRole("heading", { name: "Password changed" })
    ).toBeVisible();
    expect(screen.getByRole("link", { name: "Continue" })).toHaveAttribute(
      "href",
      "/auth/sign-in?email=sam%40acme.test&redirect=%2Facme%2Ffeedback"
    );
  });

  it("turns into the dead link page when the token ran out meanwhile", async () => {
    authClient.resetPassword.mockResolvedValue(
      refused({ code: "INVALID_TOKEN", status: 400 })
    );
    render(<ResetPassword token="abc" trip={{}} />);
    await chooseTwice("password123");
    expect(
      await screen.findByRole("heading", { name: "This link no longer works" })
    ).toBeVisible();
  });
});
