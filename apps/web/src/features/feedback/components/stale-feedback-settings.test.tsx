import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

const mockUpdate = vi.fn();
const query = vi.hoisted(() => {
  const state: { result: unknown } = { result: undefined };
  return state;
});

vi.mock("convex/react", () => ({
  useMutation: () => mockUpdate,
  useQuery: () => query.result,
}));

import { StaleFeedbackSettings } from "./stale-feedback-settings";

const isOrganizationId = (value: string): value is Id<"organizations"> =>
  value.length > 0;

const renderSettings = (isAdmin = true) => {
  const organizationId = "org1";
  if (!isOrganizationId(organizationId)) {
    throw new Error("Test organization needs an id");
  }
  return render(
    <StaleFeedbackSettings isAdmin={isAdmin} organizationId={organizationId} />
  );
};

afterEach(() => {
  mockUpdate.mockReset();
  query.result = undefined;
});

describe("StaleFeedbackSettings", () => {
  it("shows no controls until the saved settings load", () => {
    renderSettings();

    expect(screen.queryByRole("switch")).not.toBeInTheDocument();
  });

  it("shows the saved rule, not the first-run suggestions", () => {
    query.result = {
      settings: {
        action: "archive",
        daysInactive: 14,
        enabled: true,
        excludeStatuses: ["open"],
      },
    };
    renderSettings();

    expect(
      screen.getByRole("switch", { name: "Clean up stale feedback" })
    ).toBeChecked();
    expect(screen.getByRole("textbox", { name: "Inactive for" })).toHaveValue(
      "14"
    );
    expect(screen.getByRole("radio", { name: /trash/ })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Open" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Planned" })).not.toBeChecked();
    expect(screen.getByRole("button", { name: "Save changes" })).toBeDisabled();
  });

  it("lets an admin turn cleanup on and saves the full rule", async () => {
    query.result = { settings: undefined };
    const user = userEvent.setup();
    renderSettings();

    const toggle = screen.getByRole("switch", {
      name: "Clean up stale feedback",
    });
    expect(toggle).not.toBeChecked();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();

    toggle.focus();
    await user.keyboard(" ");
    const days = screen.getByRole("textbox", { name: "Inactive for" });
    await user.clear(days);
    await user.type(days, "0");
    expect(screen.getByRole("button", { name: "Save changes" })).toBeDisabled();

    await user.clear(days);
    await user.type(days, "45");
    await user.click(screen.getByRole("radio", { name: /trash/ }));
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    expect(mockUpdate).toHaveBeenCalledWith({
      organizationId: "org1",
      settings: {
        action: "archive",
        daysInactive: 45,
        enabled: true,
        excludeStatuses: ["planned", "in_progress"],
      },
    });
  });

  it("is read-only for team members", () => {
    query.result = { settings: undefined };
    renderSettings(false);

    expect(
      screen.getByRole("switch", { name: "Clean up stale feedback" })
    ).toBeDisabled();
    expect(
      screen.queryByRole("button", { name: "Save changes" })
    ).not.toBeInTheDocument();
  });
});
