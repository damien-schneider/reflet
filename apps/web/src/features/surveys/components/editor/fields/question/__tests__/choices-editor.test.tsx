import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { ChoicesEditor } from "@/features/surveys/components/editor/fields/question/choices-editor";

const onSave = vi.fn();

function Editor({ start }: { start: string[] }) {
  const [choices, setChoices] = useState(start);
  return (
    <ChoicesEditor
      allowOther={false}
      choices={choices}
      onAllowOtherChange={vi.fn()}
      onChoicesChange={(next, renamed) => {
        onSave(next, renamed);
        setChoices(next);
      }}
    />
  );
}

const names = () =>
  screen.getAllByRole<HTMLInputElement>("textbox").map(({ value }) => value);

describe("ChoicesEditor", () => {
  it("goes on to a new option with Enter and keeps what was typed", async () => {
    const user = userEvent.setup();
    render(<Editor start={["Price", "Speed"]} />);

    await user.type(screen.getByLabelText("Option 2"), " of support{Enter}");

    expect(onSave).toHaveBeenLastCalledWith(
      ["Price", "Speed of support", "Option 3"],
      { from: "Speed", to: "Speed of support" }
    );
    expect(screen.getByLabelText("Option 3")).toHaveFocus();
    await user.keyboard("Trust");
    await user.tab();
    expect(names()).toEqual(["Price", "Speed of support", "Trust"]);
  });

  it("turns a pasted list into options, without repeats", async () => {
    const user = userEvent.setup();
    render(<Editor start={["Price", "Option 2"]} />);

    await user.click(screen.getByLabelText("Option 2"));
    await user.paste("Speed\nPrice\n\n Trust ");

    expect(names()).toEqual(["Price", "Speed", "Trust"]);
  });

  it("removes the right option and never makes two alike", async () => {
    const user = userEvent.setup();
    render(<Editor start={["Option 1", "Option 3"]} />);

    await user.click(screen.getByRole("button", { name: "Add an option" }));
    expect(names()).toEqual(["Option 1", "Option 3", "Option 4"]);

    await user.click(screen.getByRole("button", { name: "Remove “Option 3”" }));
    expect(names()).toEqual(["Option 1", "Option 4"]);
  });
});
