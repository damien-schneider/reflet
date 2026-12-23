import { Dialog, DialogContent, DialogTitle } from "@ctrl-ui/react/ui/dialog";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { expect, it } from "vitest";
import { useFocusReturn } from "@/hooks/use-focus-return";
import { useKeyboardShortcuts } from "@/hooks/use-keyboard-shortcuts";

/** A page whose main part has the focus, as after a move to it. */
function Page() {
  const [isOpen, setIsOpen] = useState(false);
  useKeyboardShortcuts({ "?": () => setIsOpen(true) });
  useFocusReturn(isOpen);
  return (
    <main tabIndex={-1}>
      <a href="/requests">Back to all requests</a>
      <button onClick={() => setIsOpen(true)} type="button">
        Keys
      </button>
      <Dialog onOpenChange={setIsOpen} open={isOpen}>
        <DialogContent>
          <DialogTitle>Keyboard shortcuts</DialogTitle>
        </DialogContent>
      </Dialog>
    </main>
  );
}

const closeSheet = async () => {
  await screen.findByRole("dialog");
  await waitFor(() =>
    expect(screen.getByRole("dialog")).toContainElement(
      screen.getByRole("button", { name: "Close" })
    )
  );
  await userEvent.keyboard("{Escape}");
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
};

it("goes back to the page itself, not to its first link", async () => {
  render(<Page />);
  act(() => screen.getByRole("main").focus());
  await userEvent.keyboard("?");
  await closeSheet();
  expect(screen.getByRole("main")).toHaveFocus();
});

it("goes back to the button that was pressed", async () => {
  render(<Page />);
  await userEvent.click(screen.getByRole("button", { name: "Keys" }));
  await closeSheet();
  expect(screen.getByRole("button", { name: "Keys" })).toHaveFocus();
});
