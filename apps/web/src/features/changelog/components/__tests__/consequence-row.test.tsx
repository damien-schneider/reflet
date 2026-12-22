import { EnvelopeSimple } from "@phosphor-icons/react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ConsequenceRow } from "@/features/changelog/components/publication/consequence-row";
import type { Consequence } from "@/features/changelog/lib/editor/announcement";

const onToggle = vi.fn();

const renderRow = (consequence: Consequence) =>
  render(
    <ul>
      <ConsequenceRow
        billingHref="/billing"
        consequence={consequence}
        icon={EnvelopeSimple}
        isOn
        onToggle={onToggle}
      />
    </ul>
  );

describe("ConsequenceRow", () => {
  it("is a switch named after what it does and whom it reaches", async () => {
    renderRow({ sub: "Everyone who subscribed", title: "Email 218 people" });
    const control = screen.getByRole("switch", { name: "Email 218 people" });
    expect(control).toHaveAccessibleDescription("Everyone who subscribed");
    expect(control).toBeChecked();
    await userEvent.click(control);
    expect(onToggle.mock.lastCall?.[0]).toBe(false);
  });

  it("is off and shows the way to Pro when the plan is in the way", () => {
    renderRow({
      blockedBy: "plan",
      sub: "Release emails need Pro.",
      title: "Email your subscribers",
    });
    const control = screen.getByRole("switch");
    expect(control).not.toBeChecked();
    expect(control).toBeDisabled();
    expect(screen.getByRole("link", { name: "See plans" })).toHaveAttribute(
      "href",
      "/billing"
    );
  });
});
