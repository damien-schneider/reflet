import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import { PortalAccount } from "@/features/portal/shell/nav/portal-account";
import { resetConvex } from "@/testing/fake-convex";
import { aPortal } from "@/testing/portal-fixture";

vi.mock("convex/react", () => import("@/testing/fake-convex"));
vi.mock("@/lib/auth-client", () => import("@/testing/fake-auth-client"));

beforeEach(resetConvex);

const openAccount = async (isTeam: boolean, portal = aPortal()) => {
  render(
    <PortalAccount
      portal={portal}
      viewer={{
        isAdmin: false,
        isEmailVerified: true,
        isTeam,
        kind: "person",
        person: { name: "Theo Martin" },
      }}
    />
  );
  await userEvent
    .setup()
    .click(screen.getByRole("button", { name: "Your account" }));
  await screen.findByRole("menuitem", { name: "Sign out" });
};

it("keeps a customer’s account with the company", async () => {
  await openAccount(false);
  expect(
    screen.getByRole("menuitem", { name: "Account settings" })
  ).toHaveAttribute("href", "/acme/account");
  expect(
    screen.queryByRole("menuitem", { name: "Open the dashboard" })
  ).toBeNull();
});

it("leads the team to the account it has in the dashboard", async () => {
  await openAccount(true);
  expect(
    screen.getByRole("menuitem", { name: "Account settings" })
  ).toHaveAttribute("href", "/dashboard/account");
});

it("offers no settings on the company’s own domain, where they don’t work", async () => {
  await openAccount(false, { ...aPortal(), basePath: "" });
  expect(
    screen.queryByRole("menuitem", { name: "Account settings" })
  ).toBeNull();
});
