import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { CopyButton } from "@/components/copy-button";

describe("CopyButton", () => {
  it("shows the state in the words of its label", async () => {
    const user = userEvent.setup();
    render(
      <CopyButton label="Copy link" text="Copy" value="reflet.app/acme" />
    );

    await user.click(screen.getByRole("button", { name: "Copy link" }));

    expect(await navigator.clipboard.readText()).toBe("reflet.app/acme");
    const button = await screen.findByRole("button", {
      name: "Copied to clipboard",
    });
    expect(button).toHaveTextContent("Copied");
    expect(screen.getByRole("status")).toHaveTextContent("Copied to clipboard");
  });

  it("tells the reader what to do when the browser refuses", async () => {
    const user = userEvent.setup();
    vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(
      new Error("denied")
    );
    render(
      <CopyButton label="Copy link" text="Copy" value="reflet.app/acme" />
    );

    await user.click(screen.getByRole("button", { name: "Copy link" }));

    expect(
      await screen.findByText(
        "Couldn’t copy. Select the text and copy it manually."
      )
    ).toBeInTheDocument();
  });
});
