import { api } from "@reflet/backend/convex/_generated/api";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

interface Workspace {
  role: string;
  slug: string;
}

const workspaces = vi.hoisted(
  (): { active?: Workspace; all?: Workspace[] } => ({})
);

vi.mock("convex/react", () => import("@/testing/fake-convex"));
vi.mock("next/navigation", () => import("@/testing/fake-navigation"));
vi.mock("@/features/organizations/hooks/use-active-organization", () => ({
  useActiveOrganization: () => ({
    activeOrganization: workspaces.active,
    organizations: workspaces.all,
  }),
  useRememberOrganization: () => vi.fn(),
}));

import { StartPro } from "@/features/onboarding/components/start-pro";
import { toId } from "@/lib/convex-helpers";
import { answer, resetConvex } from "@/testing/fake-convex";
import { currentAddress, redirect, visit } from "@/testing/fake-navigation";

beforeEach(() => {
  resetConvex();
  visit("/dashboard/start-pro");
  answer(api.organizations.mutations.create, {
    id: toId("organizations", "org1"),
    slug: "acme",
  });
  workspaces.active = undefined;
  workspaces.all = undefined;
});

describe("StartPro", () => {
  it("creates the first workspace, then opens its billing on the period picked", async () => {
    workspaces.all = [];
    render(<StartPro isYearly={false} />);
    await userEvent.type(
      screen.getByRole("textbox", { name: "Name of your product or team" }),
      "Acme{Enter}"
    );
    await waitFor(() =>
      expect(currentAddress()).toBe(
        "/dashboard/acme/project/billing?period=monthly"
      )
    );
  });

  it("opens the billing of the workspace you were in", () => {
    workspaces.active = { role: "member", slug: "beta" };
    workspaces.all = [{ role: "owner", slug: "acme" }, workspaces.active];
    expect(() => render(<StartPro isYearly />)).toThrow("Redirected");
    expect(redirect).toHaveBeenCalledWith(
      "/dashboard/beta/project/billing?period=yearly",
      "replace"
    );
  });

  it("prefers a workspace you can pay for when none was open", () => {
    workspaces.all = [
      { role: "member", slug: "beta" },
      { role: "owner", slug: "acme" },
    ];
    expect(() => render(<StartPro isYearly />)).toThrow("Redirected");
    expect(redirect).toHaveBeenCalledWith(
      "/dashboard/acme/project/billing?period=yearly",
      "replace"
    );
  });

  it("waits for the list before it decides", () => {
    render(<StartPro isYearly />);
    expect(redirect).not.toHaveBeenCalled();
    expect(screen.getByText("Loading dashboard")).toBeInTheDocument();
  });
});
