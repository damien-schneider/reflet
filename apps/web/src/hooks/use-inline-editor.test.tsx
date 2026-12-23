import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it } from "vitest";
import { useInlineEditor } from "@/hooks/use-inline-editor";

function Name({ startsOpen }: { startsOpen?: boolean }) {
  const { backRef, close, isEditing, open } = useInlineEditor({ startsOpen });
  return isEditing ? (
    <button onClick={close} type="button">
      Save
    </button>
  ) : (
    <button onClick={open} ref={backRef} type="button">
      Edit
    </button>
  );
}

const press = (name: string) =>
  userEvent.click(screen.getByRole("button", { name }));

it("takes no focus until the editor closes, then gives it to the way in", async () => {
  render(<Name />);
  expect(screen.getByRole("button", { name: "Edit" })).not.toHaveFocus();
  await press("Edit");
  await press("Save");
  expect(screen.getByRole("button", { name: "Edit" })).toHaveFocus();
});

it("can start open", async () => {
  render(<Name startsOpen />);
  await press("Save");
  expect(screen.getByRole("button", { name: "Edit" })).toHaveFocus();
});
