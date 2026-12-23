import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SubscribersSheet } from "@/features/changelog/components/subscribers/subscribers-sheet";
import { toId } from "@/lib/convex-helpers";
import { resetConvex } from "@/testing/fake-convex";

vi.mock("convex/react", () => import("@/testing/fake-convex"));

const focused = () =>
  document.activeElement instanceof HTMLElement ? document.activeElement : null;

describe("SubscribersSheet", () => {
  beforeEach(resetConvex);

  it("starts on its text, so one Escape closes it", async () => {
    const user = userEvent.setup();
    render(
      <SubscribersSheet
        isPublic
        organizationId={toId("organizations", "org_1")}
        orgSlug="acme"
        subscribers={{
          emailsEnabled: true,
          isPartial: false,
          subscriberCount: 3,
        }}
      />
    );
    const trigger = screen.getByRole("button", { name: "Subscribers" });

    trigger.focus();
    await user.keyboard("{Enter}");
    const panel = await screen.findByRole("dialog", { name: "Subscribers" });
    await waitFor(() => expect(panel).toContainElement(focused()));
    expect(focused()?.tagName).toBe("DIV");
    expect(panel).toHaveTextContent(
      "3 people get an email when a release goes out."
    );

    await user.keyboard("{Escape}");
    await waitFor(() => expect(panel).not.toBeInTheDocument());
    expect(trigger).toHaveFocus();
  });
});
