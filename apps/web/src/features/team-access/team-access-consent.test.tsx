import { api } from "@reflet/backend/convex/_generated/api";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { ConvexError } from "convex/values";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  allSent,
  answer,
  refuse,
  resetConvex,
  sentTo,
} from "@/testing/fake-convex";
import { TeamAccessConsent } from "./team-access-consent";
import { returnUrlFor } from "./team-access-delivery";

const { approve, getTarget } = api.team_access.connect;
const APP_ORIGIN = "https://app.acme.com";
const STATE = "s".repeat(43);
const READY_TARGET = {
  isMember: true,
  organizationName: "Acme",
  origin: APP_ORIGIN,
  originProblem: null,
};

vi.mock("convex/react", () => import("@/testing/fake-convex"));
vi.mock("@/features/auth/components/unified-auth/unified-auth-form", () => ({
  default: () => null,
}));

const lookUp = vi.fn(() => READY_TARGET);
const opener = { closed: false, postMessage: vi.fn() };

beforeEach(() => {
  resetConvex();
  answer(getTarget, lookUp);
  Object.defineProperty(window, "opener", {
    configurable: true,
    value: opener,
  });
  vi.spyOn(window, "close").mockImplementation(() => undefined);
});
afterEach(() => {
  vi.clearAllMocks();
  vi.restoreAllMocks();
});

function renderConsent(
  overrides: { code_challenge?: string; return_to?: string } = {}
) {
  render(
    <TeamAccessConsent
      searchParams={{
        code_challenge: "c".repeat(43),
        origin: APP_ORIGIN,
        public_key: "fb_pub_test",
        state: STATE,
        ...overrides,
      }}
    />
  );
}

it("rejects a malformed link before looking anything up", () => {
  renderConsent({ code_challenge: "short" });
  expect(screen.getByText(/Start again from your app/)).toBeTruthy();
  expect(lookUp).not.toHaveBeenCalled();
});

it("explains how to enable team tools when the key has no allowed domains", () => {
  answer(getTarget, {
    ...READY_TARGET,
    originProblem: "no_allowed_domains",
  });
  renderConsent();
  expect(
    screen.getByText(
      "Add this app’s domain to its key in Reflet, under Developers and Keys, to turn on team tools."
    )
  ).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Allow" })).toBeNull();
});

it("sends the code only to the origin the server validated, then closes", async () => {
  answer(approve, { code: "one-time-code" });
  renderConsent();

  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "Allow" }));
  });

  expect(sentTo(approve)).toEqual([
    {
      codeChallenge: "c".repeat(43),
      origin: APP_ORIGIN,
      publicKey: "fb_pub_test",
    },
  ]);
  expect(opener.postMessage).toHaveBeenCalledWith(
    { code: "one-time-code", state: STATE, type: "reflet:team-access" },
    APP_ORIGIN
  );
  expect(screen.getByText(/signed in on app\.acme\.com/)).toBeTruthy();
  expect(window.close).toHaveBeenCalled();
});

it("tells the app the member cancelled", () => {
  renderConsent();
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  expect(opener.postMessage).toHaveBeenCalledWith(
    { error: "cancelled", state: STATE, type: "reflet:team-access" },
    APP_ORIGIN
  );
  expect(allSent()).toEqual([]);
});

it("explains that the page must be opened from the app when there is no opener", () => {
  Object.defineProperty(window, "opener", { configurable: true, value: null });
  renderConsent();
  expect(screen.getByText(/Sign in with Reflet/)).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Allow" })).toBeNull();
});

it("keeps the member on the consent with the reason when approval fails", async () => {
  refuse(approve, new ConvexError("You’re not a member"));
  renderConsent();

  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "Allow" }));
  });

  expect(screen.getByRole("alert")).toHaveTextContent("You’re not a member");
  expect(screen.getByRole("button", { name: "Allow" })).not.toHaveAttribute(
    "aria-disabled",
    "true"
  );
  expect(opener.postMessage).not.toHaveBeenCalled();
});

it("refuses to send the member back anywhere but the app that asked", () => {
  renderConsent({ return_to: "https://evil.test/?reflet-team=" });
  expect(screen.getByText(/Start again from your app/)).toBeTruthy();
  expect(lookUp).not.toHaveBeenCalled();
});

it("takes the member back to the app page instead of a popup when the app asked to", async () => {
  Object.defineProperty(window, "opener", { configurable: true, value: null });
  answer(approve, { code: "one-time-code" });
  renderConsent({ return_to: `${APP_ORIGIN}/billing?reflet-team=` });

  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "Allow" }));
  });

  expect(screen.getByText(/Taking you back to app\.acme\.com/)).toBeTruthy();
  expect(opener.postMessage).not.toHaveBeenCalled();
  expect(window.close).not.toHaveBeenCalled();
});

it("carries the code or the cancellation back with the state, keeping the app’s own parameters", () => {
  const target = {
    returnTo: `${APP_ORIGIN}/billing?tab=invoices&reflet-team=`,
    state: STATE,
  };

  const allowed = new URL(returnUrlFor(target, { code: "one-time-code" }));
  expect(allowed.origin + allowed.pathname).toBe(`${APP_ORIGIN}/billing`);
  expect(Object.fromEntries(allowed.searchParams)).toEqual({
    "reflet-team": "",
    "reflet-team-code": "one-time-code",
    "reflet-team-state": STATE,
    tab: "invoices",
  });

  const cancelled = new URL(returnUrlFor(target, { error: "cancelled" }));
  expect(cancelled.searchParams.get("reflet-team-error")).toBe("cancelled");
  expect(cancelled.searchParams.has("reflet-team-code")).toBe(false);
});
