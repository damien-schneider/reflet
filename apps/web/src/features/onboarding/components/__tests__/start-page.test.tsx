import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { FunctionReference } from "convex/server";
import { getFunctionName } from "convex/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const convex = vi.hoisted(() => ({
  calls: [] as [string, unknown][],
  failWith: null as Error | null,
  setup: undefined as unknown,
}));
const org = vi.hoisted(() => ({
  current: { _id: "org1", isPublic: false, name: "Acme", role: "owner" },
}));
const router = vi.hoisted(() => ({ push: vi.fn(), redirect: vi.fn() }));

vi.mock("convex/react", () => ({
  useMutation: (reference: FunctionReference<"mutation">) => {
    const name = getFunctionName(reference);
    return (args: unknown) => {
      convex.calls.push([name, args]);
      return convex.failWith
        ? Promise.reject(convex.failWith)
        : Promise.resolve("new-request");
    };
  },
  useQuery: (_reference: unknown, args: unknown) =>
    args === "skip" ? undefined : convex.setup,
}));
vi.mock("next/navigation", () => ({
  redirect: router.redirect,
  usePathname: () => "/dashboard/acme/start",
  useRouter: () => ({ push: router.push }),
}));
vi.mock("@/features/organizations/hooks/use-active-organization", () => ({
  useActiveOrganization: () => ({
    activeOrganization: { ...org.current, slug: "acme" },
  }),
}));
vi.mock("@/features/dashboard/hooks/use-signed-in-person", () => ({
  useSignedInPerson: () => ({ name: "Maya Chen" }),
}));

import { StartPage } from "@/features/onboarding/components/start-page";

const NOTHING_YET = {
  firstRelease: null,
  firstRequest: null,
  hasInvited: false,
  hasLogo: false,
  isPublic: false,
  widgetSeen: false,
};
const setupWith = (steps: object, flags: object = {}) => ({
  showChecklist: true,
  showWelcome: false,
  steps: { ...NOTHING_YET, ...steps },
  ...flags,
});

beforeEach(() => {
  convex.calls = [];
  convex.failWith = null;
  convex.setup = setupWith({});
  org.current = { ...org.current, isPublic: false, role: "owner" };
});
afterEach(() => {
  vi.clearAllMocks();
});

describe("the welcome", () => {
  beforeEach(() => {
    convex.setup = setupWith({}, { showWelcome: true });
  });

  it("turns on what is picked, and only that", async () => {
    const user = userEvent.setup();
    render(<StartPage slug="acme" />);
    const dialog = screen.getByRole("dialog", {
      name: "Where can customers reach Acme?",
    });
    await user.click(within(dialog).getByRole("switch", { name: "Support" }));
    await user.click(within(dialog).getByRole("button", { name: "Turn on 1" }));

    await waitFor(() =>
      expect(convex.calls).toEqual([
        ["organizations/mutations:update", { id: "org1", isPublic: true }],
        [
          "organizations/first_visit:finishWelcome",
          { organizationId: "org1", outcome: "completed" },
        ],
      ])
    );
  });

  it("turns nothing on when it is skipped with Escape", async () => {
    const user = userEvent.setup();
    render(<StartPage slug="acme" />);
    await user.keyboard("{Escape}");

    await waitFor(() =>
      expect(convex.calls).toEqual([
        [
          "organizations/first_visit:finishWelcome",
          { organizationId: "org1", outcome: "skipped" },
        ],
      ])
    );
  });

  it("has nothing to turn on when every switch is off", async () => {
    const user = userEvent.setup();
    render(<StartPage slug="acme" />);
    await user.click(screen.getByRole("switch", { name: "Support" }));
    await user.click(screen.getByRole("switch", { name: "Public portal" }));
    expect(screen.getByRole("button", { name: "Turn on" })).toBeDisabled();
  });
});

describe("getting started", () => {
  it("opens on the step to do now and writes a real request down", async () => {
    const user = userEvent.setup();
    render(<StartPage slug="acme" />);
    expect(
      screen.getByRole("heading", { level: 1, name: "Welcome, Maya" })
    ).toBeVisible();
    expect(screen.getByText("1 of 7")).toBeVisible();

    await user.type(
      screen.getByLabelText("What did a customer ask you for lately?"),
      "  Export as CSV {Enter}"
    );
    expect(convex.calls).toEqual([
      [
        "feedback/mutations:create",
        { description: "", organizationId: "org1", title: "Export as CSV" },
      ],
    ]);
    expect(
      await screen.findByRole("link", { name: "Export as CSV" })
    ).toHaveAttribute("href", expect.stringContaining("new-request"));
    expect(
      screen.getByLabelText("What else did somebody ask for?")
    ).toHaveValue("");
  });

  it("asks for words before it writes an empty request", async () => {
    const user = userEvent.setup();
    render(<StartPage slug="acme" />);
    await user.click(screen.getByRole("button", { name: "Add request" }));
    expect(
      screen.getByText("Say in a few words what somebody asked for.")
    ).toBeVisible();
    expect(convex.calls).toEqual([]);
  });

  it("keeps what was typed when the server refuses it", async () => {
    const user = userEvent.setup();
    convex.failWith = new Error("offline");
    render(<StartPage slug="acme" />);
    const field = screen.getByLabelText(/What did a customer ask/);
    await user.type(field, "Dark mode{Enter}");
    expect(await screen.findByText(/Couldn’t add it/)).toBeVisible();
    expect(field).toHaveValue("Dark mode");
  });

  it("offers to open the portal, then its address", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<StartPage slug="acme" />);
    await user.click(screen.getByRole("button", { name: /Share your portal/ }));
    expect(
      await screen.findByRole("button", { name: "Make it public" })
    ).toBeVisible();

    org.current = { ...org.current, isPublic: true };
    convex.setup = setupWith({ isPublic: true });
    rerender(<StartPage slug="acme" />);
    expect(
      screen.getByRole("button", { name: "Copy the address of your portal" })
    ).toBeVisible();
  });

  it("puts itself away and goes to the requests", async () => {
    const user = userEvent.setup();
    render(<StartPage slug="acme" />);
    await user.click(
      screen.getByRole("button", { name: "I’ll find my own way" })
    );
    expect(convex.calls).toEqual([
      [
        "organizations/first_visit:dismissChecklist",
        { organizationId: "org1" },
      ],
    ]);
    await waitFor(() =>
      expect(router.push).toHaveBeenCalledWith("/dashboard/acme")
    );
  });

  it("says so when nothing is left to do", () => {
    convex.setup = setupWith({
      firstRelease: { id: "r", title: "One" },
      firstRequest: { id: "f", title: "Two" },
      hasInvited: true,
      hasLogo: true,
      isPublic: true,
      widgetSeen: true,
    });
    render(<StartPage slug="acme" />);
    expect(screen.getByText("7 of 7")).toBeVisible();
    expect(screen.getByText(/Everything is set up/)).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Done, go to requests" })
    ).toBeVisible();
  });

  it("is not for members", () => {
    org.current = { ...org.current, role: "member" };
    render(<StartPage slug="acme" />);
    expect(router.redirect).toHaveBeenCalledWith("/dashboard/acme");
  });
});
