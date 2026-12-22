import { api } from "@reflet/backend/convex/_generated/api";
import { renderHook } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { useCustomerConversations } from "@/features/support/hooks/use-customer-conversations";
import type { GuestSession } from "@/features/support/hooks/use-guest-session";
import { toId } from "@/lib/convex-helpers";
import {
  answer,
  answerPart,
  resetConvex,
  setAuth,
} from "@/testing/fake-convex";

type Guest = Pick<GuestSession, "guestEmail" | "guestId">;

const browser = vi.hoisted((): { guest: Guest } => ({
  guest: { guestEmail: null, guestId: null },
}));

vi.mock("convex/react", () => import("@/testing/fake-convex"));
vi.mock("@/features/support/hooks/use-guest-session", () => ({
  useGuestSession: () => browser.guest,
}));

const { listForGuest, listForUser } = api.support.conversations;
const TEAM = { _id: toId("organizations", "org_1"), slug: "acme" };
const ADA: Guest = { guestEmail: "ada@example.com", guestId: "g1" };

const read = () =>
  renderHook(() => useCustomerConversations(TEAM)).result.current;

beforeEach(() => {
  resetConvex();
  setAuth({ isAuthenticated: false, isLoading: false });
  browser.guest = { guestEmail: null, guestId: null };
});

it("knows at once that a new visitor wrote nothing", () => {
  expect(read()).toEqual({ conversations: [], credential: undefined });
});

it("does not count an id that was only made for a file", () => {
  browser.guest = { guestEmail: null, guestId: "g1" };
  expect(read().conversations).toEqual([]);
});

it("keeps what a guest wrote in the list after they sign in, newest first", () => {
  setAuth({ isAuthenticated: true, isLoading: false });
  browser.guest = ADA;
  answerPart(listForGuest, [{ _id: "asked-before", lastMessageAt: 3 }]);
  answerPart(listForUser, [
    { _id: "newest", lastMessageAt: 5 },
    { _id: "oldest", lastMessageAt: 1 },
  ]);

  const { conversations, credential } = read();
  expect(conversations?.map(({ _id }) => _id)).toEqual([
    "newest",
    "asked-before",
    "oldest",
  ]);
  expect(credential).toEqual({ guestId: "g1", kind: "guest" });
});

it("waits for both lists before it says there is nothing", () => {
  setAuth({ isAuthenticated: true, isLoading: false });
  browser.guest = ADA;
  answer(listForUser, []);
  expect(read().conversations).toBeUndefined();
});
