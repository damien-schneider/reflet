import { Form } from "@ctrl-ui/react/ui/form";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DateField } from "@/components/date/date-field";
import { DateTimeField } from "@/components/date/date-time-field";
import { FormField } from "@/components/ui/form/form-field";
import type { DayTime } from "@/lib/day-time";

const onChange = vi.fn();
const january = (date: number) => new Date(2027, 0, date);
const day = (date: number) => january(date).getTime();

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers({ now: day(4), toFake: ["Date"] });
  return () => {
    vi.useRealTimers();
  };
});

function TargetDate({ initial }: { initial: Date | null }) {
  const [value, setValue] = useState(initial);
  return (
    <FormField label="Target date" name="targetDate">
      <DateField
        emptyLabel="No date"
        onChange={(next) => {
          setValue(next);
          onChange(next);
        }}
        value={value}
      />
    </FormField>
  );
}

describe("DateField", () => {
  it("reads as its label and its day, and takes a day from the calendar", async () => {
    const user = userEvent.setup();
    render(<TargetDate initial={null} />);
    const field = screen.getByRole("combobox", { name: "Target date" });
    expect(field).toHaveTextContent("No date");

    await user.click(field);
    await user.click(screen.getByRole("button", { name: /January 8th, 2027/ }));

    expect(onChange).toHaveBeenLastCalledWith(january(8));
    expect(field).toHaveTextContent("Jan 8");
    expect(screen.queryByRole("grid")).not.toBeInTheDocument();
  });

  it("offers no date by its name, once there is one", async () => {
    const user = userEvent.setup();
    render(<TargetDate initial={january(8)} />);
    await user.click(screen.getByRole("combobox"));
    await user.click(screen.getByRole("button", { name: "No date" }));
    expect(onChange).toHaveBeenLastCalledWith(null);
  });
});

describe("DateTimeField", () => {
  const starts = (value: DayTime, errors = {}) =>
    render(
      <Form errors={errors}>
        <DateTimeField
          from={day(8)}
          label="Starts"
          name="startsAt"
          onChange={onChange}
          value={value}
        />
      </Form>
    );

  it("changes the day and the time apart from each other", async () => {
    const user = userEvent.setup();
    starts({ day: day(8), time: "09:00" });
    const time = screen.getByLabelText("Starts, time");
    await user.clear(time);
    expect(onChange).toHaveBeenLastCalledWith({ day: day(8), time: "" });

    await user.click(screen.getByRole("combobox", { name: "Starts" }));
    expect(
      screen.getByRole("button", { name: /January 7th, 2027/ })
    ).toBeDisabled();
    expect(
      screen.queryByRole("button", { name: "Pick a day" })
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /January 9th, 2027/ }));
    expect(onChange).toHaveBeenLastCalledWith({ day: day(9), time: "09:00" });
  });

  it("carries what the form says about it", () => {
    starts({ day: null, time: "" }, { startsAt: "Say when it starts." });
    const field = screen.getByRole("combobox", { name: "Starts" });
    expect(field).toHaveAccessibleDescription("Say when it starts.");
    expect(field).toHaveAttribute("aria-invalid", "true");
  });
});
