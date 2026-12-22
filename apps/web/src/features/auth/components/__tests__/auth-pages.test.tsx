import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  params: new URLSearchParams(),
  requestPasswordReset: vi.fn(),
  resetPassword: vi.fn(),
  sendVerificationEmail: vi.fn(),
  verifyEmail: vi.fn(),
}));

vi.mock("next/navigation", () => ({ useSearchParams: () => mocks.params }));
vi.mock("@/lib/auth-client", () => ({
  authClient: {
    requestPasswordReset: mocks.requestPasswordReset,
    resetPassword: mocks.resetPassword,
    sendVerificationEmail: mocks.sendVerificationEmail,
    useSession: () => ({ data: null }),
    verifyEmail: mocks.verifyEmail,
  },
}));

import { CheckEmail } from "@/features/auth/components/pages/check-email";
import { ForgotPassword } from "@/features/auth/components/pages/forgot-password";
import { ResetPassword } from "@/features/auth/components/pages/reset-password";
import { VerifyEmail } from "@/features/auth/components/pages/verify-email";

const accepted = { data: {}, error: null };
const refused = (error: { code?: string; status: number }) => ({
  data: null,
  error,
});

beforeEach(() => {
  vi.clearAllMocks();
  mocks.params = new URLSearchParams();
});

describe("CheckEmail", () => {
  it("opens the inbox it knows and waits before it sends again", async () => {
    mocks.params = new URLSearchParams("email=sam@gmail.com");
    mocks.sendVerificationEmail.mockResolvedValue(accepted);
    const user = userEvent.setup();
    render(<CheckEmail />);
    expect(screen.getByRole("link", { name: "Open Gmail" })).toHaveAttribute(
      "href",
      expect.stringContaining("mail.google.com")
    );
    await user.click(
      screen.getByRole("button", { name: "Resend verification email" })
    );
    expect(await screen.findByText("Sent to sam@gmail.com.")).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Send again in 30 s" })
    ).toHaveAttribute("aria-disabled", "true");
  });

  it("says why a resend was refused instead of claiming it was sent", async () => {
    mocks.params = new URLSearchParams("email=sam@acme.test");
    mocks.sendVerificationEmail.mockResolvedValue(refused({ status: 429 }));
    const user = userEvent.setup();
    render(<CheckEmail />);
    await user.click(
      screen.getByRole("button", { name: "Resend verification email" })
    );
    expect(await screen.findByText(/Too many tries/)).toBeVisible();
    expect(screen.queryByText(/^Sent to/)).toBeNull();
  });
});

describe("VerifyEmail", () => {
  it("offers a new link when the old one is dead, without a session", async () => {
    mocks.params = new URLSearchParams("error=TOKEN_EXPIRED");
    mocks.sendVerificationEmail.mockResolvedValue(accepted);
    const user = userEvent.setup();
    render(<VerifyEmail />);
    expect(
      screen.getByRole("heading", { name: "This link no longer works" })
    ).toBeVisible();
    await user.type(screen.getByLabelText("Email"), "sam@acme.test{Enter}");
    expect(await screen.findByText("Sent to sam@acme.test.")).toBeVisible();
    expect(mocks.sendVerificationEmail).toHaveBeenCalledWith({
      callbackURL: "/auth/verify-email",
      email: "sam@acme.test",
    });
  });

  it("checks a token that is still in the address", async () => {
    mocks.params = new URLSearchParams("token=abc");
    mocks.verifyEmail.mockResolvedValue(accepted);
    await act(async () => {
      render(<VerifyEmail />);
    });
    expect(
      await screen.findByRole("heading", { name: "Email verified" })
    ).toBeVisible();
  });

  it("does not claim success for a token the server refuses", async () => {
    mocks.params = new URLSearchParams("token=abc");
    mocks.verifyEmail.mockResolvedValue(refused({ status: 401 }));
    render(<VerifyEmail />);
    expect(
      await screen.findByRole("heading", { name: "This link no longer works" })
    ).toBeVisible();
  });
});

describe("ForgotPassword", () => {
  it("does not say whether the account exists", async () => {
    mocks.params = new URLSearchParams("email=sam@acme.test");
    mocks.requestPasswordReset.mockResolvedValue(accepted);
    const user = userEvent.setup();
    render(<ForgotPassword />);
    expect(screen.getByLabelText("Email")).toHaveValue("sam@acme.test");
    await user.click(screen.getByRole("button", { name: "Send reset link" }));
    expect(
      await screen.findByRole("heading", { name: "Check your inbox" })
    ).toBeVisible();
    expect(screen.getByText(/has an account, a link/)).toBeVisible();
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

  it("offers a new link when this one carries an error or nothing", () => {
    mocks.params = new URLSearchParams("error=INVALID_TOKEN");
    render(<ResetPassword />);
    expect(
      screen.getByRole("link", { name: "Send a new link" })
    ).toHaveAttribute("href", "/auth/forgot-password");
  });

  it("changes the password", async () => {
    mocks.params = new URLSearchParams("token=abc");
    mocks.resetPassword.mockResolvedValue(accepted);
    render(<ResetPassword />);
    await chooseTwice("password123");
    await waitFor(() =>
      expect(mocks.resetPassword).toHaveBeenCalledWith({
        newPassword: "password123",
        token: "abc",
      })
    );
    expect(
      await screen.findByRole("heading", { name: "Password changed" })
    ).toBeVisible();
  });

  it("turns into the dead link page when the token ran out meanwhile", async () => {
    mocks.params = new URLSearchParams("token=abc");
    mocks.resetPassword.mockResolvedValue(
      refused({ code: "INVALID_TOKEN", status: 400 })
    );
    render(<ResetPassword />);
    await chooseTwice("password123");
    expect(
      await screen.findByRole("heading", { name: "This link no longer works" })
    ).toBeVisible();
  });
});
