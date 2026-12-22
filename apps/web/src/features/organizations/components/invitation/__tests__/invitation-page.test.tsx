import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const accept = vi.hoisted(() => vi.fn());
const remember = vi.hoisted(() => vi.fn());
const push = vi.hoisted(() => vi.fn());
const auth = vi.hoisted(() => ({ signOut: vi.fn(), useSession: vi.fn() }));
const server = vi.hoisted(() => ({ invitation: undefined as unknown }));

vi.mock("convex/react", () => ({
  useMutation: () => accept,
  useQuery: () => server.invitation,
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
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

const TOKEN = "token1";
const DAY = 86_400_000;
const pending = {
  email: "theo@example.com",
  expiresAt: Date.now() + DAY,
  organizationName: "Acme",
  role: "member",
  status: "pending",
};
const signedInAs = (email: string | null) =>
  auth.useSession.mockReturnValue({
    data: email ? { user: { email } } : null,
    isPending: false,
  });

beforeEach(() => {
  vi.clearAllMocks();
  accept.mockResolvedValue("org1");
  signedInAs("Theo@Example.com");
  server.invitation = pending;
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

    expect(accept).toHaveBeenCalledWith({ token: TOKEN });
    expect(remember).toHaveBeenCalledWith("org1");
    await waitFor(() => expect(push).toHaveBeenCalledWith("/dashboard"));
  });

  it("stays and says why when joining fails", async () => {
    const user = userEvent.setup();
    accept.mockRejectedValue(new Error("offline"));
    render(<InvitationPage token={TOKEN} />);
    await user.click(acceptButton());

    expect(
      await screen.findByText("Couldn’t accept the invitation. Try again.")
    ).toBeVisible();
    expect(acceptButton()).toBeEnabled();
    expect(push).not.toHaveBeenCalled();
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
    expect(accept).not.toHaveBeenCalled();
  });

  it("offers to switch when somebody else is signed in", async () => {
    const user = userEvent.setup();
    auth.signOut.mockResolvedValue({ error: null });
    signedInAs("maya@example.com");
    render(<InvitationPage token={TOKEN} />);
    expect(screen.getByText("maya@example.com")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Switch account" }));
    expect(auth.signOut).toHaveBeenCalledOnce();
    expect(accept).not.toHaveBeenCalled();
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
      { ...pending, status: "accepted" },
      "This invitation was already accepted",
    ],
  ])("says what to do when it %s", (_case, invitation, title) => {
    server.invitation = invitation;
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
    server.invitation = undefined;
    render(<InvitationPage token={TOKEN} />);
    expect(screen.getByRole("status")).toHaveTextContent(
      "Loading the invitation…"
    );
  });
});
