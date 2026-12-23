const EXISTING_ACCOUNT =
  "This email already has an account. Choose “Not you?” and enter it again to sign in.";
const DEAD_LINK = "This link has expired or was already used.";
const NO_PROVIDER =
  "This sign-in is not set up on this server. Use your email instead.";

/** Better Auth's codes, answered with what to do next. */
const MESSAGE_BY_CODE = new Map([
  ["INVALID_EMAIL", "Enter a valid email address, like name@company.com."],
  [
    "INVALID_EMAIL_OR_PASSWORD",
    "This password is not right. Try again, reset it, or go back and use Google or GitHub if you signed up that way.",
  ],
  ["INVALID_TOKEN", DEAD_LINK],
  ["PASSWORD_TOO_LONG", "Use a shorter password, up to 128 characters."],
  ["PASSWORD_TOO_SHORT", "Use at least 8 characters."],
  ["PROVIDER_NOT_FOUND", NO_PROVIDER],
  ["TOKEN_EXPIRED", DEAD_LINK],
  ["USER_ALREADY_EXISTS", EXISTING_ACCOUNT],
  ["USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL", EXISTING_ACCOUNT],
]);

const TOO_MANY_REQUESTS = 429;

interface AuthError {
  code?: string;
  message?: string;
  status?: number;
}

export function authErrorMessage(error: AuthError, fallback: string): string {
  if (error.status === TOO_MANY_REQUESTS) {
    return "Too many tries. Wait a few minutes, then try again.";
  }
  const known = error.code ? MESSAGE_BY_CODE.get(error.code) : undefined;
  return known ?? (error.message || fallback);
}

export const isUnverified = ({ code }: AuthError) =>
  code === "EMAIL_NOT_VERIFIED";

export const isDeadLink = ({ code }: AuthError) =>
  code === "INVALID_TOKEN" || code === "TOKEN_EXPIRED";

/** Why Google or GitHub sent somebody back: a Cancel there, mostly. */
export const socialFailure = (code: string | string[]): string =>
  code === "account_not_linked"
    ? "This email already has an account. Enter it below and sign in with your password."
    : "That didn’t sign you in. Try again, or use your email.";
