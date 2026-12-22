import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const acme = vi.hoisted(() => ({
  _id: "invitation1",
  organizationLogo: null,
  organizationName: "Acme",
  role: "member",
  token: "token1",
}));
const server = vi.hoisted(() => ({ invitations: [acme] }));
const accept = vi.hoisted(() => vi.fn());
const remember = vi.hoisted(() => vi.fn());
const push = vi.hoisted(() => vi.fn());

vi.mock("convex/react", () => ({
  useMutation: () => accept,
  useQuery: () => server.invitations,
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/features/organizations/hooks/use-active-organization", () => ({
  useRememberOrganization: () => remember,
}));

import { PendingInvitations } from "@/features/organizations/components/invitation/pending-invitations";

beforeEach(() => {
  vi.clearAllMocks();
  server.invitations = [acme];
  accept.mockResolvedValue("org1");
});

describe("PendingInvitations", () => {
  it("opens the workspace you joined when it was the only one", async () => {
    render(<PendingInvitations />);
    await userEvent.click(
      screen.getByRole("button", { name: "Accept the invitation to Acme" })
    );
    expect(remember).toHaveBeenCalledWith("org1");
    await waitFor(() => expect(push).toHaveBeenCalledWith("/dashboard"));
  });

  it("stays for the next one when there are more", async () => {
    const beta = { ...acme, _id: "invitation2", organizationName: "Beta" };
    server.invitations = [acme, { ...beta, token: "token2" }];
    render(<PendingInvitations />);
    await userEvent.click(
      screen.getByRole("button", { name: "Accept the invitation to Acme" })
    );
    expect(
      screen.getByRole("button", { name: "Accept the invitation to Beta" })
    ).toBeEnabled();
    expect(push).not.toHaveBeenCalled();
  });

  it("says so when every one is answered", () => {
    server.invitations = [];
    render(<PendingInvitations />);
    expect(screen.getByText("You answered every invitation.")).toBeVisible();
    expect(
      screen.getByRole("link", { name: "Open the dashboard" })
    ).toHaveAttribute("href", "/dashboard");
  });
});
