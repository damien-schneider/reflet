import { Dialog, DialogContent, DialogTitle } from "@ctrl-ui/react/ui/dialog";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useRef, useState } from "react";
import { describe, expect, it } from "vitest";
import { useFocusHeir } from "@/hooks/use-focus-heir";

const LONG_ENOUGH_MS = 200;

const press = (name: string) =>
  userEvent.click(screen.getByRole("button", { name }));

const button = (name: string) => screen.getByRole("button", { name });

/** "Publish" goes away once the server says so, not when it is pressed. */
function Footer({ isOnline }: { isOnline: boolean }) {
  const heirRef = useRef<HTMLButtonElement>(null);
  const place = useFocusHeir(() => heirRef.current);
  return (
    <>
      <div {...place}>
        {isOnline ? null : <button type="button">Publish</button>}
        <button ref={heirRef} type="button">
          Survey state
        </button>
      </div>
      <button type="button">Elsewhere</button>
    </>
  );
}

/** Every step replaces the button of the one before. */
function Steps({ step }: { step: number }) {
  const heirRef = useRef<HTMLButtonElement>(null);
  const place = useFocusHeir(() => heirRef.current);
  return (
    <div {...place}>
      <button key={step} ref={heirRef} type="button">
        Step {step}
      </button>
    </div>
  );
}

const waitLongEnough = () =>
  new Promise((resolve) => {
    setTimeout(resolve, LONG_ENOUGH_MS);
  });

describe("useFocusHeir", () => {
  it("gives the focus of what went away to what stays", async () => {
    const { rerender } = render(<Footer isOnline={false} />);
    await press("Publish");
    rerender(<Footer isOnline />);
    await waitFor(() => expect(button("Survey state")).toHaveFocus());
  });

  it("does it again when the heir goes away too", async () => {
    const { rerender } = render(<Steps step={1} />);
    await press("Step 1");
    rerender(<Steps step={2} />);
    await waitFor(() => expect(button("Step 2")).toHaveFocus());
    rerender(<Steps step={3} />);
    await waitFor(() => expect(button("Step 3")).toHaveFocus());
  });

  it.each(["Release", "Open the sheet"])(
    "takes over when a sheet sends the focus to %s",
    async (name) => {
      const page = (step: number) => (
        <>
          <button aria-label="Open the sheet" type="button" />
          <div aria-label="Release" role="dialog" tabIndex={-1}>
            <Steps step={step} />
          </div>
        </>
      );
      const { rerender } = render(page(1));
      await press("Step 1");
      rerender(page(2));
      act(() => screen.getByLabelText(name, { exact: true }).focus());
      await waitFor(() => expect(button("Step 2")).toHaveFocus());
    }
  );

  it("leaves people alone who went on somewhere else", async () => {
    const { rerender } = render(<Footer isOnline={false} />);
    await press("Publish");
    await press("Elsewhere");
    rerender(<Footer isOnline />);
    await waitLongEnough();
    expect(button("Elsewhere")).toHaveFocus();
  });

  it("does not take the focus when nothing had it", async () => {
    const { rerender } = render(<Footer isOnline={false} />);
    await press("Publish");
    await userEvent.click(document.body);
    rerender(<Footer isOnline />);
    await waitLongEnough();
    expect(document.body).toHaveFocus();
  });
});

/** A message with a button that opens a dialog, in the pane that is the heir. */
function Conversation({ goesAway }: { goesAway: boolean }) {
  const paneRef = useRef<HTMLElement>(null);
  const place = useFocusHeir(() => paneRef.current);
  const [isOpen, setIsOpen] = useState(false);
  const [isLinked, setIsLinked] = useState(false);
  const create = () => {
    setIsLinked(goesAway);
    setIsOpen(false);
  };
  return (
    <section aria-label="Conversation" ref={paneRef} tabIndex={-1} {...place}>
      {isLinked ? null : (
        <button onClick={() => setIsOpen(true)} type="button">
          Make a request
        </button>
      )}
      <Dialog onOpenChange={setIsOpen} open={isOpen}>
        <DialogContent>
          <DialogTitle>New request</DialogTitle>
          {isOpen ? (
            <button onClick={create} type="button">
              Create
            </button>
          ) : null}
        </DialogContent>
      </Dialog>
    </section>
  );
}

describe("useFocusHeir around a dialog", () => {
  const createRequest = async () => {
    await press("Make a request");
    await screen.findByRole("dialog");
    await press("Create");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  };

  it("lets it go back to its button", async () => {
    render(<Conversation goesAway={false} />);
    await createRequest();
    await waitLongEnough();
    expect(button("Make a request")).toHaveFocus();
  });

  it("steps in when that button is gone too", async () => {
    render(<Conversation goesAway />);
    await createRequest();
    await waitFor(() => expect(screen.getByRole("region")).toHaveFocus());
  });
});
