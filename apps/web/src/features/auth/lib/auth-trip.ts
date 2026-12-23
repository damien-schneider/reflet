import { safeRedirectPath } from "@/features/auth/lib/safe-redirect-path";

/** What one auth page tells the next, also through a link in an email. */
export interface AuthTrip {
  /** Whose account it is about. */
  email?: string;
  /** Where they were going when the sign-in got in the way. */
  redirectTo?: string;
}

type AuthPageName =
  | "check-email"
  | "forgot-password"
  | "reset-password"
  | "sign-in"
  | "verify-email";

export type PageQuery = Readonly<Record<string, string | string[] | undefined>>;

const single = (value: PageQuery[string]): string | undefined =>
  typeof value === "string" && value !== "" ? value : undefined;

/** The address of an auth page that still knows who it is about. */
export function authPath(
  page: AuthPageName,
  { email, redirectTo }: AuthTrip = {}
): string {
  const query = new URLSearchParams({
    ...(email && { email }),
    ...(redirectTo && { redirect: redirectTo }),
  }).toString();
  return query ? `/auth/${page}?${query}` : `/auth/${page}`;
}

/** Reads it back. Anybody can write an address, so the destination is checked. */
export const readAuthTrip = ({ email, redirect }: PageQuery): AuthTrip => ({
  email: single(email),
  redirectTo: safeRedirectPath(single(redirect)),
});
