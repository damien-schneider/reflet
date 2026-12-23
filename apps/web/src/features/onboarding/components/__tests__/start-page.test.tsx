import { api } from "@reflet/backend/convex/_generated/api";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const org = vi.hoisted(() => ({
  current: { _id: "org1", isPublic: false, name: "Acme", role: "owner" },
}));

vi.mock("convex/react", () => import("@/testing/fake-convex"));
vi.mock("next/navigation", () => import("@/testing/fake-navigation"));
vi.mock("@/features/organizations/hooks/use-active-organization", () => ({
  useActiveOrganization: () => ({
    activeOrganization: { ...org.current, slug: "acme" },
  }),
}));
vi.mock("@/features/dashboard/hooks/use-signed-in-person", () => ({
  useSignedInPerson: () => ({ name: "Maya Chen" }),
}));

import { StartPage } from "@/features/onboarding/components/start-page";
import type { Setup, SetupFacts } from "@/features/onboarding/lib/setup-steps";
import { toId } from "@/lib/convex-helpers";
import { allSent, answer, refuse, resetConvex } from "@/testing/fake-convex";
import { currentAddress, redirect, visit } from "@/testing/fake-navigation";

const { getSetup } = api.organizations.first_visit;
const { create } = api.feedback.mutations;

const NOTHING_YET: SetupFacts = {
  firstRelease: null,
  firstRequest: null,
  hasInvited: false,
  hasLogo: false,
  isPublic: false,
  widgetSeen: false,
};
const setupWith = (
  steps: Partial<SetupFacts>,
  flags: Partial<Setup> = {}
): Setup => ({
  showChecklist: true,
  showWelcome: false,
  steps: { ...NOTHING_YET, ...steps },
  ...flags,
});

beforeEach(() => {
  resetConvex();
  visit("/dashboard/acme/start");
  answer(getSetup, setupWith({}));
  answer(create, toId("feedback", "new-request"));
  org.current = { ...org.current, isPublic: false, role: "owner" };
});

describe("the welcome", () => {
  beforeEach(() => {
    answer(getSetup, setupWith({}, { showWelcome: true }));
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
      expect(allSent()).toEqual([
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
      expect(allSent()).toEqual([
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
    expect(screen.getByRole("button", { name: "Turn on" })).toHaveAttribute(
      "aria-disabled",
      "true"
    );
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
    expect(allSent()).toEqual([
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
    expect(allSent()).toEqual([]);
  });

  it("keeps what was typed when the server refuses it", async () => {
    const user = userEvent.setup();
    refuse(create);
    render(<StartPage slug="acme" />);
    const field = screen.getByLabelText(/What did a customer ask/);
    await user.type(field, "Dark mode{Enter}");
    expect(await screen.findByText(/Couldn’t add the request/)).toBeVisible();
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
    answer(getSetup, setupWith({ isPublic: true }));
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
    expect(allSent()).toEqual([
      [
        "organizations/first_visit:dismissChecklist",
        { organizationId: "org1" },
      ],
    ]);
    await waitFor(() => expect(currentAddress()).toBe("/dashboard/acme"));
  });

  it("says so when nothing is left to do", () => {
    answer(
      getSetup,
      setupWith({
        firstRelease: { id: toId("releases", "r"), title: "One" },
        firstRequest: { id: toId("feedback", "f"), title: "Two" },
        hasInvited: true,
        hasLogo: true,
        isPublic: true,
        widgetSeen: true,
      })
    );
    render(<StartPage slug="acme" />);
    expect(screen.getByText("7 of 7")).toBeVisible();
    expect(screen.getByText(/Everything is set up/)).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Done, go to requests" })
    ).toBeVisible();
  });

  it("is not for members", () => {
    org.current = { ...org.current, role: "member" };
    expect(() => render(<StartPage slug="acme" />)).toThrow("Redirected");
    expect(redirect).toHaveBeenCalledWith("/dashboard/acme");
  });
});
