import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { takeFocus } from "@/lib/take-focus";

function InPlaceOf({ isDialogOpen = false }: { isDialogOpen?: boolean }) {
  const [isEditing, setIsEditing] = useState(false);
  const editor = isEditing ? (
    <input aria-label="Name" ref={takeFocus} />
  ) : (
    <button onClick={() => setIsEditing(true)} type="button">
      Edit
    </button>
  );
  return isDialogOpen ? <div role="dialog">{editor}</div> : editor;
}

function OpensDialog() {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <button onClick={() => setIsOpen(true)} type="button">
        Open
      </button>
      {isOpen ? (
        <div role="dialog">
          <input aria-label="Name" ref={takeFocus} />
        </div>
      ) : null}
    </>
  );
}

describe("takeFocus", () => {
  it("focuses the field that takes the place of a button", async () => {
    render(<InPlaceOf />);
    await userEvent.click(screen.getByRole("button", { name: "Edit" }));
    expect(screen.getByLabelText("Name")).toHaveFocus();
  });

  it("focuses the next step of an open dialog", async () => {
    render(<InPlaceOf isDialogOpen />);
    await userEvent.click(screen.getByRole("button", { name: "Edit" }));
    expect(screen.getByLabelText("Name")).toHaveFocus();
  });

  it("writes on from the end of a text", async () => {
    render(
      <textarea aria-label="Text" defaultValue="Dark mode" ref={takeFocus} />
    );
    await userEvent.keyboard(" at night");
    expect(screen.getByLabelText("Text")).toHaveValue("Dark mode at night");
  });

  it("leaves a dialog that opens to remember its button", async () => {
    render(<OpensDialog />);
    await userEvent.click(screen.getByRole("button", { name: "Open" }));
    expect(screen.getByRole("button", { name: "Open" })).toHaveFocus();
  });
});
