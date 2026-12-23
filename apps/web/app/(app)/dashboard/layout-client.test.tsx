import DashboardLayoutClient from "@app/(app)/dashboard/layout-client";
import { fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { resetConvex, setAuth } from "@/testing/fake-convex";
import { pretendLayout } from "@/testing/fake-layout";
import { visit } from "@/testing/fake-navigation";

const dashboard = vi.hoisted(() => ({ fails: false }));
vi.mock("convex/react", () => import("@/testing/fake-convex"));
vi.mock("next/navigation", () => import("@/testing/fake-navigation"));
vi.mock("@/features/auth/components/unified-auth/unified-auth-form", () => ({
  default: ({ redirectTo }: { redirectTo?: string }) => (
    <p data-back-to={redirectTo}>Sign in</p>
  ),
}));
vi.mock("@/features/dashboard/components/frame/dashboard-frame", () => ({
  DashboardFrame: ({ children }: { children: ReactNode }) => {
    if (dashboard.fails) {
      throw new Error("Dashboard query failed");
    }
    return children;
  },
}));

beforeEach(() => {
  resetConvex();
  setAuth({ isAuthenticated: false, isLoading: true });
  visit("/dashboard/acme", { orgSlug: "acme" });
  pretendLayout();
  dashboard.fails = false;
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({
      addEventListener: vi.fn(),
      matches: false,
      removeEventListener: vi.fn(),
    }))
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("keeps the same shell while authentication resolves without exposing private content", () => {
  const { container } = render(
    <DashboardLayoutClient>
      <p>Private feedback</p>
    </DashboardLayoutClient>
  );
  expect(screen.queryByText("Private feedback")).not.toBeInTheDocument();
  const shell = container.querySelector("[data-app-shell]");
  expect(shell).not.toBeNull();

  setAuth({ isAuthenticated: true, isLoading: false });
  expect(screen.getByText("Private feedback")).toBeVisible();
  expect(container.querySelector("[data-app-shell]")).toBe(shell);

  setAuth({ isAuthenticated: false, isLoading: false });
  expect(screen.getByText("Sign in")).toBeVisible();
  expect(screen.queryByText("Private feedback")).not.toBeInTheDocument();
});

it("brings people back to the filtered list they opened, not only to its page", () => {
  visit("/dashboard/acme/roadmap?owner=maya", { orgSlug: "acme" });
  setAuth({ isAuthenticated: false, isLoading: false });
  render(<DashboardLayoutClient>{null}</DashboardLayoutClient>);
  expect(screen.getByText("Sign in")).toHaveAttribute(
    "data-back-to",
    "/dashboard/acme/roadmap?owner=maya"
  );
});

it("keeps a way to every page when the frame fails", () => {
  setAuth({ isAuthenticated: true, isLoading: false });
  dashboard.fails = true;
  vi.spyOn(console, "error").mockImplementation(() => undefined);

  const { container } = render(
    <DashboardLayoutClient>
      <p>Private inbox</p>
    </DashboardLayoutClient>
  );

  const alert = screen.getByRole("alert");
  expect(container.querySelector("[data-app-shell-content]")).toContainElement(
    alert
  );
  expect(screen.getByRole("link", { name: "Feedback" })).toHaveAttribute(
    "href",
    "/dashboard/acme"
  );
  expect(alert).toHaveTextContent("Something went wrong");
  expect(screen.queryByText("Private inbox")).not.toBeInTheDocument();

  dashboard.fails = false;
  fireEvent.click(screen.getByRole("button", { name: "Try again" }));
  expect(screen.getByText("Private inbox")).toBeVisible();
});
