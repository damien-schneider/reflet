import { api } from "@reflet/backend/convex/_generated/api";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  capture: vi.fn(),
  env: { NEXT_PUBLIC_SKIP_EMAIL_VERIFICATION: "false" },
  signIn: vi.fn(),
  signUp: vi.fn(),
  social: vi.fn(),
}));

vi.mock("convex/react", () => import("@/testing/fake-convex"));
vi.mock("next/navigation", () => import("@/testing/fake-navigation"));
vi.mock("@reflet/env/web", () => ({ env: mocks.env }));
vi.mock("@/lib/analytics", () => ({ capture: mocks.capture }));
vi.mock("@/lib/auth-client", () => ({
  authClient: {
    signIn: { email: mocks.signIn, social: mocks.social },
    signUp: { email: mocks.signUp },
  },
}));

import UnifiedAuthForm from "@/features/auth/components/unified-auth/unified-auth-form";
import { answer, refuse, resetConvex } from "@/testing/fake-convex";
import { currentAddress, router, visit } from "@/testing/fake-navigation";

const { checkEmailExists } = api.auth.helpers;

const accepted = { data: {}, error: null };

/** Types an address and goes on to the step that follows from it. */
const continueAs = async (email: string, exists: boolean) => {
  const user = userEvent.setup();
  answer(checkEmailExists, { exists });
  await user.type(screen.getByLabelText("Email"), `${email}{Enter}`);
  await screen.findByLabelText("Password");
  return user;
};

beforeEach(() => {
  vi.clearAllMocks();
  resetConvex();
  visit("/auth/sign-in");
  mocks.env.NEXT_PUBLIC_SKIP_EMAIL_VERIFICATION = "false";
  mocks.signIn.mockResolvedValue(accepted);
  mocks.signUp.mockResolvedValue(accepted);
  mocks.social.mockResolvedValue(accepted);
});

describe("email step", () => {
  it("asks for nothing but the address", () => {
    render(<UnifiedAuthForm />);
    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Sign in or create an account",
      })
    ).toBeVisible();
    expect(screen.queryByLabelText("Password")).toBeNull();
    expect(screen.getByLabelText("Email")).toHaveAttribute(
      "autocomplete",
      "email"
    );
  });

  it("does not look up something that is not an address", async () => {
    const lookUp = vi.fn(() => ({ exists: false }));
    answer(checkEmailExists, lookUp);
    const user = userEvent.setup();
    render(<UnifiedAuthForm />);
    await user.type(screen.getByLabelText("Email"), "ada");
    await user.click(screen.getByRole("button", { name: "Continue" }));
    expect(
      await screen.findByText(/Enter a valid email address/)
    ).toBeVisible();
    expect(lookUp).not.toHaveBeenCalled();
  });

  it("stays put and says so when the lookup fails", async () => {
    const user = userEvent.setup();
    refuse(checkEmailExists);
    render(<UnifiedAuthForm />);
    await user.type(screen.getByLabelText("Email"), "ada@acme.com{Enter}");
    expect(await screen.findByText(/Couldn’t check this email/)).toBeVisible();
  });

  it("starts from the address an invitation was sent to", () => {
    render(<UnifiedAuthForm defaultEmail="ada@acme.com" headingLevel={2} />);
    expect(screen.getByLabelText("Email")).toHaveValue("ada@acme.com");
    expect(screen.getByRole("heading", { level: 2 })).toBeVisible();
    expect(screen.queryByRole("heading", { level: 1 })).toBeNull();
  });
});

describe("someone with an account", () => {
  it("moves to the password, focused, and signs in", async () => {
    const onSuccess = vi.fn();
    render(<UnifiedAuthForm onSuccess={onSuccess} />);
    const user = await continueAs("ada@acme.com", true);
    expect(screen.getByRole("heading", { name: "Welcome back" })).toBeVisible();
    expect(screen.getByLabelText("Password")).toHaveFocus();

    await user.type(screen.getByLabelText("Password"), "short{Enter}");
    await waitFor(() => expect(currentAddress()).toBe("/pending-invitations"));
    expect(mocks.signIn).toHaveBeenCalledWith({
      email: "ada@acme.com",
      password: "short",
    });
    expect(mocks.capture).toHaveBeenCalledWith("sign_in_completed", {
      method: "email",
    });
    expect(onSuccess).toHaveBeenCalledOnce();
  });

  it("goes back to the page they came from, never to another site", async () => {
    const { unmount } = render(<UnifiedAuthForm redirectTo="/acme/roadmap" />);
    let user = await continueAs("ada@acme.com", true);
    await user.type(screen.getByLabelText("Password"), "pass{Enter}");
    await waitFor(() => expect(currentAddress()).toBe("/acme/roadmap"));
    unmount();

    render(<UnifiedAuthForm redirectTo="//evil.test" />);
    user = await continueAs("ada@acme.com", true);
    await user.type(screen.getByLabelText("Password"), "pass{Enter}");
    await waitFor(() =>
      expect(router.push).toHaveBeenLastCalledWith("/pending-invitations")
    );
  });

  it("says what to do about a wrong password", async () => {
    mocks.signIn.mockResolvedValue({
      data: null,
      error: { code: "INVALID_EMAIL_OR_PASSWORD", status: 401 },
    });
    render(<UnifiedAuthForm />);
    const user = await continueAs("ada@acme.com", true);
    await user.type(screen.getByLabelText("Password"), "wrong{Enter}");
    expect(await screen.findByText(/This password is not right/)).toBeVisible();
    expect(router.push).not.toHaveBeenCalled();
    expect(
      screen.getByRole("link", { name: "Forgot password?" })
    ).toHaveAttribute("href", "/auth/forgot-password?email=ada%40acme.com");
  });

  it("sends an unverified address to its inbox", async () => {
    mocks.signIn.mockResolvedValue({
      data: null,
      error: { code: "EMAIL_NOT_VERIFIED", status: 403 },
    });
    render(<UnifiedAuthForm />);
    const user = await continueAs("ada@acme.com", true);
    await user.type(screen.getByLabelText("Password"), "pass{Enter}");
    await waitFor(() =>
      expect(currentAddress()).toBe("/auth/check-email?email=ada%40acme.com")
    );
  });

  it("lets them show the password and change the address", async () => {
    render(<UnifiedAuthForm />);
    const user = await continueAs("ada@acme.com", true);
    await user.click(screen.getByRole("button", { name: "Show password" }));
    expect(screen.getByLabelText("Password")).toHaveAttribute("type", "text");

    await user.click(screen.getByRole("button", { name: "Not you?" }));
    const email = await screen.findByLabelText("Email");
    expect(email).toHaveValue("ada@acme.com");
    expect(email).toHaveFocus();
  });
});

describe("someone new", () => {
  it("creates the account and sends them to their inbox", async () => {
    render(<UnifiedAuthForm redirectTo="/invite/abc" />);
    const user = await continueAs("new@acme.com", false);
    expect(
      screen.getByRole("heading", { name: "Create your account" })
    ).toBeVisible();
    await user.type(screen.getByLabelText("Password"), "password123");
    await user.type(
      screen.getByLabelText("Confirm password"),
      "password123{Enter}"
    );
    await waitFor(() =>
      expect(currentAddress()).toBe("/auth/check-email?email=new%40acme.com")
    );
    expect(mocks.signUp).toHaveBeenCalledWith({
      callbackURL: "/invite/abc",
      email: "new@acme.com",
      name: "new",
      password: "password123",
    });
    expect(mocks.capture).toHaveBeenCalledWith("sign_up_completed", {
      method: "email",
    });
  });

  it("skips the inbox where addresses are not verified", async () => {
    mocks.env.NEXT_PUBLIC_SKIP_EMAIL_VERIFICATION = "true";
    render(<UnifiedAuthForm />);
    const user = await continueAs("new@acme.com", false);
    await user.type(screen.getByLabelText("Password"), "password123");
    await user.type(
      screen.getByLabelText("Confirm password"),
      "password123{Enter}"
    );
    await waitFor(() => expect(currentAddress()).toBe("/pending-invitations"));
  });

  it("explains a button it disables", async () => {
    render(<UnifiedAuthForm />);
    const user = await continueAs("new@acme.com", false);
    const submit = screen.getByRole("button", { name: "Create account" });
    await user.type(screen.getByLabelText("Password"), "password123");
    await user.type(screen.getByLabelText("Confirm password"), "passw");
    expect(screen.queryByText("Passwords do not match")).toBeNull();
    expect(submit).toBeEnabled();

    await user.type(screen.getByLabelText("Confirm password"), "X");
    expect(screen.getByText("Passwords do not match")).toBeVisible();
    expect(submit).toBeDisabled();
  });
});

describe("social sign-in", () => {
  it("comes back to the page that asked", async () => {
    const user = userEvent.setup();
    render(<UnifiedAuthForm redirectTo="/auth/devtools?state=x" />);
    await user.click(
      screen.getByRole("button", { name: "Continue with Google" })
    );
    expect(mocks.social).toHaveBeenCalledWith({
      callbackURL: "/auth/devtools?state=x",
      provider: "google",
    });
  });

  it("cannot be started twice, and can be tried again after going back", async () => {
    const user = userEvent.setup();
    render(<UnifiedAuthForm />);
    await user.click(
      screen.getByRole("button", { name: "Continue with GitHub" })
    );
    expect(mocks.social).toHaveBeenCalledWith({
      callbackURL: "/dashboard",
      provider: "github",
    });
    const google = screen.getByRole("button", { name: "Continue with Google" });
    expect(google).toBeDisabled();
    window.dispatchEvent(new Event("pageshow"));
    await waitFor(() => expect(google).toBeEnabled());
  });

  it("says why it failed and lets the person retry", async () => {
    mocks.social.mockResolvedValue({
      data: null,
      error: { code: "PROVIDER_NOT_FOUND", status: 404 },
    });
    const user = userEvent.setup();
    render(<UnifiedAuthForm />);
    await user.click(
      screen.getByRole("button", { name: "Continue with GitHub" })
    );
    expect(await screen.findByText(/not set up on this server/)).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Continue with GitHub" })
    ).toBeEnabled();
  });
});
