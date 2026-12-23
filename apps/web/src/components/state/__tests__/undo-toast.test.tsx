import { Toaster, toast } from "@ctrl-ui/react/ui/toast";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { showUndoToast } from "@/components/state/undo-toast";

const FAILURE = "Couldn’t undo that. Nothing else has changed.";

/**
 * An urgent toast is hidden from assistive technology while a live region
 * speaks for it, and is a dialog of its own once focus is inside. Either way
 * this is the toast that people see.
 */
const URGENT_TOAST = { hidden: true };

function show(onUndo: () => Promise<unknown> | unknown) {
  render(<Toaster />);
  act(() => {
    showUndoToast({ message: "Moved to Planned", onUndo });
  });
}

describe("showUndoToast", () => {
  afterEach(() => {
    act(() => toast.dismiss());
  });

  it("runs the undo once and goes away", async () => {
    const user = userEvent.setup();
    const onUndo = vi.fn().mockResolvedValue(null);
    show(onUndo);

    expect(await screen.findByText("Moved to Planned")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Undo" }));

    expect(onUndo).toHaveBeenCalledOnce();
    await waitFor(() =>
      expect(screen.queryByText("Moved to Planned")).toBeNull()
    );
    expect(screen.queryByRole("alertdialog", URGENT_TOAST)).toBeNull();
  });

  it("says so when the undo fails, and offers another try", async () => {
    const user = userEvent.setup();
    const onUndo = vi
      .fn()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce(null);
    show(onUndo);

    await user.click(await screen.findByRole("button", { name: "Undo" }));
    expect(
      await screen.findByRole("alertdialog", URGENT_TOAST)
    ).toHaveTextContent(FAILURE);
    await user.click(
      screen.getByRole("button", { hidden: true, name: "Try again" })
    );

    await waitFor(() => expect(onUndo).toHaveBeenCalledTimes(2));
    await waitFor(() =>
      expect(screen.queryByRole("alertdialog", URGENT_TOAST)).toBeNull()
    );
  });

  it("catches an undo that throws at once", async () => {
    const user = userEvent.setup();
    show(() => {
      throw new Error("no longer there");
    });

    await user.click(await screen.findByRole("button", { name: "Undo" }));

    expect(
      await screen.findByRole("alertdialog", URGENT_TOAST)
    ).toHaveTextContent(FAILURE);
  });
});
