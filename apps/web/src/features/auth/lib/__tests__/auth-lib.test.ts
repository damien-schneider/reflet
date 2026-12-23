import { describe, expect, it } from "vitest";
import {
  authErrorMessage,
  isDeadLink,
  isUnverified,
  socialFailure,
} from "@/features/auth/lib/auth-errors";
import {
  emailSchema,
  newPasswordSchema,
  passwordsDiffer,
  signInSchema,
} from "@/features/auth/lib/auth-schemas";
import { authPath, readAuthTrip } from "@/features/auth/lib/auth-trip";
import { mailboxOf } from "@/features/auth/lib/mailbox";
import { safeRedirectPath } from "@/features/auth/lib/safe-redirect-path";

const messagesOf = (result: { error?: { issues: { message: string }[] } }) =>
  result.error?.issues.map(({ message }) => message);

describe("schemas", () => {
  it("trims the address, so a space from a phone keyboard does no harm", () => {
    expect(emailSchema.parse({ email: " ada@acme.com " }).email).toBe(
      "ada@acme.com"
    );
  });

  it("says what is missing before it says what is wrong", () => {
    expect(messagesOf(emailSchema.safeParse({ email: "" }))?.[0]).toBe(
      "Enter your email address"
    );
    expect(messagesOf(emailSchema.safeParse({ email: "ada@" }))).toEqual([
      "Enter a valid email address, like name@company.com",
    ]);
  });

  it("lets an older account sign in with a short password", () => {
    expect(signInSchema.safeParse({ password: "a" }).success).toBe(true);
    expect(signInSchema.safeParse({ password: "" }).success).toBe(false);
  });

  it("asks for 8 characters when a password is chosen", () => {
    const choose = (password: string) =>
      newPasswordSchema.safeParse({ confirmPassword: password, password });
    expect(messagesOf(choose("1234567"))).toEqual([
      "Use at least 8 characters",
    ]);
    expect(choose("12345678").success).toBe(true);
  });

  it("puts a difference on the second field", () => {
    const result = newPasswordSchema.safeParse({
      confirmPassword: "password456",
      password: "password123",
    });
    expect(result.error?.issues[0]).toMatchObject({
      message: "Passwords do not match",
      path: ["confirmPassword"],
    });
  });

  it("does not call a half-typed confirmation a difference", () => {
    const against = (confirmPassword: string) =>
      passwordsDiffer({ confirmPassword, password: "password123" });
    expect(against("")).toBe(false);
    expect(against("passw")).toBe(false);
    expect(against("password123")).toBe(false);
    expect(against("passX")).toBe(true);
    expect(against("password1234")).toBe(true);
  });
});

describe("authErrorMessage", () => {
  it("does not mistake a wrong password for a wrong address", () => {
    const message = authErrorMessage(
      {
        code: "INVALID_EMAIL_OR_PASSWORD",
        message: "Invalid email or password",
      },
      "Fallback"
    );
    expect(message).toContain("This password is not right");
    expect(message).toContain("Google or GitHub");
  });

  it("asks for patience after too many tries", () => {
    expect(authErrorMessage({ status: 429 }, "Fallback")).toBe(
      "Too many tries. Wait a few minutes, then try again."
    );
  });

  it("keeps the server’s own words for codes it does not know", () => {
    expect(
      authErrorMessage({ code: "NEW", message: "Sign-ups are closed" }, "No")
    ).toBe("Sign-ups are closed");
    expect(authErrorMessage({}, "Fallback")).toBe("Fallback");
  });

  it("tells a dead link and an unverified address apart", () => {
    expect(isDeadLink({ code: "TOKEN_EXPIRED" })).toBe(true);
    expect(isDeadLink({ code: "INVALID_TOKEN" })).toBe(true);
    expect(isDeadLink({ code: "PASSWORD_TOO_SHORT" })).toBe(false);
    expect(isUnverified({ code: "EMAIL_NOT_VERIFIED" })).toBe(true);
  });
});

describe("socialFailure", () => {
  it("sends somebody with a password to the password", () => {
    expect(socialFailure("account_not_linked")).toMatch(/with your password/);
    expect(socialFailure("access_denied")).toMatch(/Try again/);
  });
});

describe("safeRedirectPath", () => {
  it("keeps a path on this site, query included", () => {
    expect(safeRedirectPath("/acme/feedback?sort=top")).toBe(
      "/acme/feedback?sort=top"
    );
  });

  it("drops destinations that would leave the site", () => {
    expect(safeRedirectPath("https://evil.test")).toBeUndefined();
    expect(safeRedirectPath("//evil.test")).toBeUndefined();
    expect(safeRedirectPath("/\\evil.test")).toBeUndefined();
    expect(safeRedirectPath("/\t/evil.test")).toBeUndefined();
    expect(safeRedirectPath("/.//evil.test")).toBeUndefined();
    expect(safeRedirectPath(undefined)).toBeUndefined();
  });
});

describe("an auth trip", () => {
  it("survives the way through an address", () => {
    const trip = {
      email: "ada+test@acme.com",
      redirectTo: "/auth/devtools?state=x&client=y",
    };
    const { pathname, searchParams } = new URL(
      authPath("reset-password", trip),
      "https://reflet.test"
    );
    expect(pathname).toBe("/auth/reset-password");
    expect(readAuthTrip(Object.fromEntries(searchParams))).toEqual(trip);
  });

  it("leaves nothing behind when nothing is known", () => {
    expect(authPath("sign-in", { email: "" })).toBe("/auth/sign-in");
    expect(readAuthTrip({ email: "", redirect: ["/a", "/b"] })).toEqual({});
  });

  it("does not carry anybody to another site", () => {
    expect(readAuthTrip({ redirect: "https://evil.test" })).toEqual({});
  });
});

describe("mailboxOf", () => {
  it("knows the inbox of common addresses only", () => {
    expect(mailboxOf("ada@Gmail.com")?.name).toBe("Gmail");
    expect(mailboxOf("ada@hotmail.com")?.name).toBe("Outlook");
    expect(mailboxOf("ada@acme.com")).toBeUndefined();
  });
});
