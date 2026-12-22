import { api } from "@reflet/backend/convex/_generated/api";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const remember = vi.hoisted(() => vi.fn());
const auth = vi.hoisted(() => ({ signOut: vi.fn(), useSession: vi.fn() }));

vi.mock("convex/react", () => import("@/testing/fake-convex"));
vi.mock("next/navigation", () => import("@/testing/fake-navigation"));
vi.mock("@/lib/auth-client", () => ({ authClient: auth }));
vi.mock("@/features/organizations/hooks/use-active-organization", () => ({
  useRememberOrganization: () => remember,
}));
vi.mock("@/features/auth/components/unified-auth/unified-auth-form", () => ({
  default: ({ redirectTo }: { redirectTo?: string }) => (
    <form aria-label="Sign in" data-redirect-to={redirectTo} />
  ),
}));

import { InvitationPage } from "@/features/organizations/components/invitation/invitation-page";
import { toId } from "@/lib/convex-helpers";
import {
  allSent,
  answer,
  answerPart,
  refuse,
  resetConvex,
  sentTo,
} from "@/testing/fake-convex";
import { currentAddress, visit } from "@/testing/fake-navigation";

const { accept } = api.organizations.invitation_actions;
const { getByToken } = api.organizations.invitations;
const TOKEN = "token1";
const DAY = 86_400_000;
const pending = {
  email: "theo@example.com",
  expiresAt: Date.now() + DAY,
  organizationName: "Acme",
  role: "member",
  status: "pending",
} as const;
const signedInAs = (email: string | null) =>
  auth.useSession.mockReturnValue({
    data: email ? { user: { email } } : null,
    isPending: false,
  });

beforeEach(() => {
  vi.clearAllMocks();
  resetConvex();
  visit("/invite/token1");
  answer(accept, toId("organizations", "org1"));
  signedInAs("Theo@Example.com");
  answerPart(getByToken, pending);
});

const acceptButton = () =>
  screen.getByRole("button", { name: "Accept invitation" });

describe("a link that works", () => {
  it("says who invites you, as what, and at which address", () => {
    render(<InvitationPage token={TOKEN} />);
    expect(
      screen.getByRole("heading", { level: 1, name: "Join Acme" })
    ).toBeVisible();
    expect(
      screen.getByText(/invited as a member, with the address theo@example.com/)
    ).toBeVisible();
  });

  it("joins, and opens that workspace", async () => {
    const user = userEvent.setup();
    render(<InvitationPage token={TOKEN} />);
    await user.click(acceptButton());

    expect(sentTo(accept)).toEqual([{ token: TOKEN }]);
    expect(remember).toHaveBeenCalledWith("org1");
    await waitFor(() => expect(currentAddress()).toBe("/dashboard"));
  });

  it("stays and says why when joining fails", async () => {
    const user = userEvent.setup();
    refuse(accept);
    render(<InvitationPage token={TOKEN} />);
    await user.click(acceptButton());

    expect(
      await screen.findByText("Couldn’t accept the invitation. Try again.")
    ).toBeVisible();
    expect(acceptButton()).toBeEnabled();
    expect(currentAddress()).toBe("/invite/token1");
  });

  it("asks a visitor to sign in and brings them back here", () => {
    signedInAs(null);
    render(<InvitationPage token={TOKEN} />);
    expect(screen.getByRole("form", { name: "Sign in" })).toHaveAttribute(
      "data-redirect-to",
      "/invite/token1"
    );
    expect(
      screen.queryByRole("button", { name: "Accept invitation" })
    ).not.toBeInTheDocument();
  });

  it("never accepts by itself after signing in", () => {
    signedInAs(null);
    const { rerender } = render(<InvitationPage token={TOKEN} />);
    signedInAs("theo@example.com");
    rerender(<InvitationPage token={TOKEN} />);
    expect(acceptButton()).toBeVisible();
    expect(allSent()).toEqual([]);
  });

  it("offers to switch when somebody else is signed in", async () => {
    const user = userEvent.setup();
    auth.signOut.mockResolvedValue({ error: null });
    signedInAs("maya@example.com");
    render(<InvitationPage token={TOKEN} />);
    expect(screen.getByText("maya@example.com")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Switch account" }));
    expect(auth.signOut).toHaveBeenCalledOnce();
    expect(allSent()).toEqual([]);
  });
});

describe("a link that does not", () => {
  it.each([
    ["was never sent", null, "This invitation doesn’t work"],
    [
      "is too old",
      { ...pending, expiresAt: Date.now() - DAY },
      "This invitation has expired",
    ],
    [
      "was used",
      { ...pending, status: "accepted" as const },
      "This invitation was already accepted",
    ],
  ])("says what to do when it %s", (_case, invitation, title) => {
    answerPart(getByToken, invitation);
    render(<InvitationPage token={TOKEN} />);
    expect(
      screen.getByRole("heading", { level: 1, name: title })
    ).toBeVisible();
    expect(screen.getByRole("link")).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "Accept invitation" })
    ).not.toBeInTheDocument();
  });

  it("says that it is still loading", () => {
    answer(getByToken, undefined);
    render(<InvitationPage token={TOKEN} />);
    expect(screen.getByRole("status")).toHaveTextContent(
      "Loading the invitation…"
    );
  });
});
