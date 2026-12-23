import { act } from "@testing-library/react";
import { useSyncExternalStore } from "react";
import { vi } from "vitest";
import type { authClient as realClient } from "@/lib/auth-client";

/**
 * The accounts of a unit test, in the place of "@/lib/auth-client":
 *
 *   vi.mock("@/lib/auth-client", () => import("@/testing/fake-auth-client"));
 *   beforeEach(resetAuthClient);
 *
 * Say whose session it is with `signInAs`. Each request is a spy that goes
 * through, until a test has one answer with `refused`:
 *
 *   authClient.signOut.mockResolvedValue(refused({ status: 429 }));
 */

type RealClient = typeof realClient;
type User = RealClient["$Infer"]["Session"]["user"];

interface Refusal {
  code?: string;
  message?: string;
  status?: number;
}

interface Reply {
  data: unknown;
  error: Refusal | null;
}

interface Session {
  user: Partial<User>;
}

/** The teammate who is "me" in the fixtures of the feedback pages. */
const ME: Session = { user: { id: "user-me" } };

const listeners = new Set<() => void>();
let session: Session | null = ME;

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

const createRequest = () =>
  vi.fn(
    (_request?: unknown): Promise<Reply> =>
      Promise.resolve({ data: {}, error: null })
  );

const requests = {
  changeEmail: createRequest(),
  changePassword: createRequest(),
  listAccounts: createRequest(),
  requestPasswordReset: createRequest(),
  resetPassword: createRequest(),
  sendVerificationEmail: createRequest(),
  signOut: createRequest(),
  updateUser: createRequest(),
  verifyEmail: createRequest(),
};
const signIn = { email: createRequest(), social: createRequest() };
const signUp = { email: createRequest() };

const useSession = () => ({
  data: useSyncExternalStore(subscribe, () => session),
  error: null,
  isPending: false,
});

export const authClient = {
  ...requests,
  signIn,
  signUp,
  useSession,
} satisfies { [Name in keyof RealClient]?: unknown };

/** What a request gives back when the server says no. */
export const refused = (error: Refusal): Reply => ({ data: null, error });

/**
 * Whose session it is, with the fields the test needs. `null` is a visitor.
 * Pages on screen follow at once.
 */
export const signInAs = (user: Partial<User> | null): void =>
  act(() => {
    session = user && { user };
    for (const listener of listeners) {
      listener();
    }
  });

/** Forgets every request and refusal, and signs in again. For `beforeEach`. */
export const resetAuthClient = (): void => {
  for (const group of [requests, signIn, signUp]) {
    for (const request of Object.values(group)) {
      request.mockReset();
    }
  }
  signInAs(ME.user);
};
