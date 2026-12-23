import { api } from "@reflet/backend/convex/_generated/api";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  capture: vi.fn(),
  env: { NEXT_PUBLIC_SKIP_EMAIL_VERIFICATION: "false" },
}));

vi.mock("convex/react", () => import("@/testing/fake-convex"));
vi.mock("next/navigation", () => import("@/testing/fake-navigation"));
vi.mock("@reflet/env/web", () => ({ env: mocks.env }));
vi.mock("@/lib/analytics", () => ({ capture: mocks.capture }));
vi.mock("@/lib/auth-client", () => import("@/testing/fake-auth-client"));

import UnifiedAuthForm from "@/features/auth/components/unified-auth/unified-auth-form";
import {
  authClient,
  refused,
  resetAuthClient,
} from "@/testing/fake-auth-client";
import { answer, refuse, resetConvex } from "@/testing/fake-convex";
import { currentAddress, router, visit } from "@/testing/fake-navigation";

const { checkEmailExists } = api.auth.helpers;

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
  resetAuthClient();
  resetConvex();
  visit("/auth/sign-in");
  mocks.env.NEXT_PUBLIC_SKIP_EMAIL_VERIFICATION = "false";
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
    render(<UnifiedAuthForm />);
    const user = await continueAs("ada@acme.com", true);
    expect(screen.getByRole("heading", { name: "Welcome back" })).toBeVisible();
    expect(screen.getByLabelText("Password")).toHaveFocus();

    await user.type(screen.getByLabelText("Password"), "short{Enter}");
    await waitFor(() => expect(currentAddress()).toBe("/pending-invitations"));
    expect(authClient.signIn.email).toHaveBeenCalledWith({
      email: "ada@acme.com",
      password: "short",
    });
    expect(mocks.capture).toHaveBeenCalledWith("sign_in_completed", {
      method: "email",
    });
  });

  it("leaves no form behind for the Back button", async () => {
    render(<UnifiedAuthForm redirectTo="/acme" />);
    const user = await continueAs("ada@acme.com", true);
    await user.type(screen.getByLabelText("Password"), "pass{Enter}");
    await waitFor(() =>
      expect(router.replace).toHaveBeenCalledWith("/acme", { scroll: true })
    );
    expect(router.push).not.toHaveBeenCalled();
  });

  it("does not move the page behind a dialog", async () => {
    const onLeave = vi.fn();
    render(<UnifiedAuthForm onLeave={onLeave} redirectTo="/acme" />);
    const user = await continueAs("ada@acme.com", true);
    await user.type(screen.getByLabelText("Password"), "pass{Enter}");
    await waitFor(() =>
      expect(router.replace).toHaveBeenCalledWith("/acme", { scroll: false })
    );
    expect(router.push).not.toHaveBeenCalled();
    expect(onLeave).toHaveBeenCalledOnce();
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
    await waitFor(() => expect(currentAddress()).toBe("/pending-invitations"));
  });

  it("says what to do about a wrong password", async () => {
    authClient.signIn.email.mockResolvedValue(
      refused({ code: "INVALID_EMAIL_OR_PASSWORD", status: 401 })
    );
    render(<UnifiedAuthForm />);
    const user = await continueAs("ada@acme.com", true);
    await user.type(screen.getByLabelText("Password"), "wrong{Enter}");
    expect(await screen.findByText(/This password is not right/)).toBeVisible();
    expect(currentAddress()).toBe("/auth/sign-in");
    expect(
      screen.getByRole("link", { name: "Forgot password?" })
    ).toHaveAttribute("href", "/auth/forgot-password?email=ada%40acme.com");
  });

  it("remembers the page behind the form for whoever forgot the password", async () => {
    render(<UnifiedAuthForm redirectTo="/acme/feedback/1" />);
    await continueAs("ada@acme.com", true);
    expect(
      screen.getByRole("link", { name: "Forgot password?" })
    ).toHaveAttribute(
      "href",
      "/auth/forgot-password?email=ada%40acme.com&redirect=%2Facme%2Ffeedback%2F1"
    );
  });

  describe("whose address is not verified yet", () => {
    beforeEach(() => {
      authClient.signIn.email.mockResolvedValue(
        refused({ code: "EMAIL_NOT_VERIFIED", status: 403 })
      );
    });

    it("sends the link before it says that a link was sent", async () => {
      render(<UnifiedAuthForm redirectTo="/acme" />);
      const user = await continueAs("ada@acme.com", true);
      await user.type(screen.getByLabelText("Password"), "pass{Enter}");
      await waitFor(() =>
        expect(currentAddress()).toBe(
          "/auth/check-email?email=ada%40acme.com&redirect=%2Facme"
        )
      );
      expect(authClient.sendVerificationEmail).toHaveBeenCalledWith({
        callbackURL: "/auth/verify-email?email=ada%40acme.com&redirect=%2Facme",
        email: "ada@acme.com",
      });
    });

    it("stays and says so when no link could be sent", async () => {
      authClient.sendVerificationEmail.mockResolvedValue(
        refused({ status: 429 })
      );
      render(<UnifiedAuthForm />);
      const user = await continueAs("ada@acme.com", true);
      await user.type(screen.getByLabelText("Password"), "pass{Enter}");
      expect(
        await screen.findByText(/not verified yet. Too many tries/)
      ).toBeVisible();
      expect(currentAddress()).toBe("/auth/sign-in");
    });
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
  it("is asked for a name, and told that other people see it", async () => {
    render(<UnifiedAuthForm />);
    const user = await continueAs("jane.doe@acme.com", false);
    const name = screen.getByLabelText("Your name");
    expect(name).toHaveFocus();
    expect(name).toHaveValue("");
    expect(name).toHaveAccessibleDescription(/Other people see it/);

    await user.type(screen.getByLabelText("Password"), "password123");
    await user.type(
      screen.getByLabelText("Confirm password"),
      "password123{Enter}"
    );
    expect(await screen.findByText("Enter your name")).toBeVisible();

    await user.type(name, "jane.doe@acme.com{Enter}");
    expect(
      await screen.findByText("Enter a name, not an email address")
    ).toBeVisible();
    expect(authClient.signUp.email).not.toHaveBeenCalled();
  });

  it("creates the account and sends them to their inbox", async () => {
    render(<UnifiedAuthForm redirectTo="/invite/abc" />);
    const user = await continueAs("new@acme.com", false);
    expect(
      screen.getByRole("heading", { name: "Create your account" })
    ).toBeVisible();
    await user.type(screen.getByLabelText("Your name"), " Ada Okafor ");
    await user.type(screen.getByLabelText("Password"), "password123");
    await user.type(
      screen.getByLabelText("Confirm password"),
      "password123{Enter}"
    );
    await waitFor(() =>
      expect(currentAddress()).toBe(
        "/auth/check-email?email=new%40acme.com&redirect=%2Finvite%2Fabc"
      )
    );
    // A typing mistake is one step back.
    expect(router.push).toHaveBeenCalledOnce();
    // Never straight to the page: a dead link would end there without a word.
    expect(authClient.signUp.email).toHaveBeenCalledWith({
      callbackURL:
        "/auth/verify-email?email=new%40acme.com&redirect=%2Finvite%2Fabc",
      email: "new@acme.com",
      name: "Ada Okafor",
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
    await user.type(screen.getByLabelText("Your name"), "Ada");
    await user.type(screen.getByLabelText("Password"), "password123");
    await user.type(
      screen.getByLabelText("Confirm password"),
      "password123{Enter}"
    );
    await waitFor(() => expect(currentAddress()).toBe("/pending-invitations"));
    expect(router.push).not.toHaveBeenCalled();
  });

  it("explains a button it disables", async () => {
    render(<UnifiedAuthForm />);
    const user = await continueAs("new@acme.com", false);
    const submit = screen.getByRole("button", { name: "Create account" });
    await user.type(screen.getByLabelText("Password"), "password123");
    await user.type(screen.getByLabelText("Confirm password"), "passw");
    expect(screen.queryByText("Passwords do not match")).toBeNull();
    expect(submit).not.toHaveAttribute("aria-disabled", "true");

    await user.type(screen.getByLabelText("Confirm password"), "X");
    expect(screen.getByText("Passwords do not match")).toBeVisible();
    expect(submit).toHaveAttribute("aria-disabled", "true");
  });
});

describe("social sign-in", () => {
  it("comes back to the page that asked", async () => {
    const user = userEvent.setup();
    render(<UnifiedAuthForm redirectTo="/auth/devtools?state=x" />);
    await user.click(
      screen.getByRole("button", { name: "Continue with Google" })
    );
    expect(authClient.signIn.social).toHaveBeenCalledWith({
      callbackURL: "/auth/devtools?state=x",
      errorCallbackURL: "/auth/sign-in?redirect=%2Fauth%2Fdevtools%3Fstate%3Dx",
      provider: "google",
    });
  });

  it("cannot be started twice, and can be tried again after going back", async () => {
    const user = userEvent.setup();
    render(<UnifiedAuthForm />);
    await user.click(
      screen.getByRole("button", { name: "Continue with GitHub" })
    );
    expect(authClient.signIn.social).toHaveBeenCalledWith({
      callbackURL: "/dashboard",
      errorCallbackURL: "/auth/sign-in",
      provider: "github",
    });
    const google = screen.getByRole("button", { name: "Continue with Google" });
    expect(google).toHaveAttribute("aria-disabled", "true");
    window.dispatchEvent(new Event("pageshow"));
    await waitFor(() =>
      expect(google).not.toHaveAttribute("aria-disabled", "true")
    );
  });

  it("says why it failed and lets the person retry", async () => {
    authClient.signIn.social.mockResolvedValue(
      refused({ code: "PROVIDER_NOT_FOUND", status: 404 })
    );
    const user = userEvent.setup();
    render(<UnifiedAuthForm />);
    await user.click(
      screen.getByRole("button", { name: "Continue with GitHub" })
    );
    expect(await screen.findByText(/not set up on this server/)).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Continue with GitHub" })
    ).not.toHaveAttribute("aria-disabled", "true");
  });
});
