import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { expect, it, vi } from "vitest";
import { ColorRow } from "@/features/project/components/color-row";

const WRONG_CODE = "Use a code like #3c3c30.";

function ButtonColor({ onChange }: { onChange: (value: string) => void }) {
  const [color, setColor] = useState("#3c3c30");
  return (
    <ColorRow
      hint="Your widgets wear it too."
      id="color"
      label="Button color"
      onValueChange={(value) => {
        setColor(value);
        onChange(value);
      }}
      value={color}
    />
  );
}

const typeColor = (text: string) => {
  const field = screen.getByRole("textbox", { name: "Button color" });
  fireEvent.change(field, { target: { value: text } });
  return field;
};

it("gives a full code while a short one is typed, and shows it on leaving", () => {
  const onChange = vi.fn();
  render(<ButtonColor onChange={onChange} />);
  const field = typeColor("E52");
  expect(onChange).toHaveBeenLastCalledWith("#ee5522");
  expect(field).toHaveValue("E52");
  fireEvent.blur(field);
  expect(field).toHaveValue("#ee5522");
});

it("says what a color looks like once a person leaves a wrong one", () => {
  render(<ButtonColor onChange={vi.fn()} />);
  const field = typeColor("olive-ish");
  expect(screen.queryByText(WRONG_CODE)).not.toBeInTheDocument();

  fireEvent.blur(field);
  expect(screen.getByRole("alert")).toHaveTextContent(WRONG_CODE);
  expect(field).toBeInvalid();
  expect(field).toHaveAccessibleDescription(WRONG_CODE);
  expect(field).toHaveValue("olive-ish");

  fireEvent.blur(typeColor("#e0592a"));
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  expect(field).toHaveAccessibleDescription("Your widgets wear it too.");
});
