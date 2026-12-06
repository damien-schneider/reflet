/**
 * @vitest-environment jsdom
 */
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

const mockGuard = vi.fn();
const mockRedirect = vi.fn();
let isAuthenticated = false;
let organization: { slug: string } | null = null;

vi.mock("react", async () => {
  const actual = await vi.importActual<typeof React>("react");
  return { ...actual, use: () => ({ orgSlug: "acme" }) };
});

vi.mock("convex/react", () => ({ useQuery: () => organization }));

vi.mock("next/navigation", () => ({
  RedirectType: { replace: "replace" },
  redirect: (...args: unknown[]) => mockRedirect(...args),
}));

vi.mock("@reflet/backend/convex/_generated/api", () => ({
  api: { organizations: { queries: { getBySlug: "getBySlug" } } },
}));

vi.mock("@/hooks/use-auth-guard", () => ({
  useAuthGuard: () => ({ guard: mockGuard, isAuthenticated }),
}));

vi.mock("@/features/public-org/components/public-org-shell", () => ({
  PublicOrgShell: () => null,
}));

import PublicOrgLayoutClient from "./layout-client";

const renderLayout = () =>
  render(
    <PublicOrgLayoutClient params={Promise.resolve({ orgSlug: "acme" })}>
      <p>Board</p>
    </PublicOrgLayoutClient>
  );

afterEach(() => {
  cleanup();
  mockGuard.mockReset();
  mockRedirect.mockReset();
  organization = null;
  window.history.replaceState(null, "", "/");
});

describe("public organization layout", () => {
  it("lets a signed-out member of a private board sign in", async () => {
    isAuthenticated = false;
    renderLayout();

    await userEvent.click(
      await screen.findByRole("button", { name: "Sign in" })
    );
    expect(mockGuard).toHaveBeenCalledTimes(1);
  });

  it("offers no sign-in to someone already signed in", async () => {
    isAuthenticated = true;
    renderLayout();

    expect(
      await screen.findByRole("heading", { name: "Organization not found" })
    ).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Sign in" })).toBeNull();
  });

  it("sends a link made before a rename to the same page under the new slug", () => {
    organization = { slug: "acme-labs" };
    window.history.replaceState(null, "", "/acme/roadmap?sort=top");
    renderLayout();

    expect(mockRedirect).toHaveBeenCalledWith(
      "/acme-labs/roadmap?sort=top",
      "replace"
    );
    expect(
      screen.queryByRole("heading", { name: "Organization not found" })
    ).toBeNull();
  });
});
