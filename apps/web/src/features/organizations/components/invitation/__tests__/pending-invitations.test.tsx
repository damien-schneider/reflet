import { api } from "@reflet/backend/convex/_generated/api";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const remember = vi.hoisted(() => vi.fn());

vi.mock("convex/react", () => import("@/testing/fake-convex"));
vi.mock("next/navigation", () => import("@/testing/fake-navigation"));
vi.mock("@/features/organizations/hooks/use-active-organization", () => ({
  useRememberOrganization: () => remember,
}));

import { PendingInvitations } from "@/features/organizations/components/invitation/pending-invitations";
import { toId } from "@/lib/convex-helpers";
import { answer, answerPart, resetConvex } from "@/testing/fake-convex";
import { currentAddress, visit } from "@/testing/fake-navigation";

const { accept } = api.organizations.invitation_actions;
const { listMyPendingInvitations } = api.organizations.invitations;
const acme = {
  _id: "invitation1",
  organizationName: "Acme",
  role: "member",
  token: "token1",
} as const;

beforeEach(() => {
  vi.clearAllMocks();
  resetConvex();
  visit("/dashboard/invitations");
  answerPart(listMyPendingInvitations, [acme]);
  answer(accept, toId("organizations", "org1"));
});

describe("PendingInvitations", () => {
  it("opens the workspace you joined when it was the only one", async () => {
    render(<PendingInvitations />);
    await userEvent.click(
      screen.getByRole("button", { name: "Accept the invitation to Acme" })
    );
    expect(remember).toHaveBeenCalledWith("org1");
    await waitFor(() => expect(currentAddress()).toBe("/dashboard"));
  });

  it("stays for the next one when there are more", async () => {
    const beta = { ...acme, _id: "invitation2", organizationName: "Beta" };
    answerPart(listMyPendingInvitations, [acme, { ...beta, token: "token2" }]);
    render(<PendingInvitations />);
    await userEvent.click(
      screen.getByRole("button", { name: "Accept the invitation to Acme" })
    );
    expect(
      screen.getByRole("button", { name: "Accept the invitation to Beta" })
    ).not.toHaveAttribute("aria-disabled", "true");
    expect(currentAddress()).toBe("/dashboard/invitations");
  });

  it("says so when every one is answered", () => {
    answer(listMyPendingInvitations, []);
    render(<PendingInvitations />);
    expect(screen.getByText("You answered every invitation.")).toBeVisible();
    expect(
      screen.getByRole("link", { name: "Open the dashboard" })
    ).toHaveAttribute("href", "/dashboard");
  });
});
