import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { DueRow } from "@/features/feedback/request/details/rows/due-row";
import { pretendLayout } from "@/testing/fake-layout";
import { READER_ZONES } from "@/testing/time-zones";

const JANUARY_8 = Date.UTC(2027, 0, 8);
const onChange = vi.fn();

const renderRow = (
  props: Partial<Parameters<typeof DueRow>[0]> = {}
): ReturnType<typeof userEvent.setup> => {
  render(
    <dl>
      <DueRow
        deadline={JANUARY_8}
        isAdmin
        isDone={false}
        onChange={onChange}
        {...props}
      />
    </dl>
  );
  return userEvent.setup();
};

const readOn = (zone: string, day: number, hour: number) => {
  vi.stubEnv("TZ", zone);
  vi.useFakeTimers({ now: new Date(2027, 0, day, hour), toFake: ["Date"] });
};

beforeAll(pretendLayout);
beforeEach(() => {
  onChange.mockClear();
  return () => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  };
});

describe.each(READER_ZONES)("the due date for a reader in %s", (zone) => {
  it("is the day somebody picked, and today until that day has passed", () => {
    readOn(zone, 8, 23);
    renderRow({ isAdmin: false });
    expect(screen.getByRole("definition")).toHaveTextContent("Jan 8, today");
  });

  it("is late the day after", () => {
    readOn(zone, 9, 0);
    renderRow();
    expect(
      screen.getByRole("button", { name: "Due: Jan 8, 1 day late" })
    ).toBeVisible();
  });

  it("stays picked in the calendar, and another day is kept as that day", async () => {
    readOn(zone, 4, 21);
    const user = renderRow();
    await user.click(screen.getByRole("button", { name: /^Due:/ }));
    expect(
      screen.getByRole("button", { name: /January 8th, 2027, selected/ })
    ).toBeVisible();
    await user.click(screen.getByRole("button", { name: /January 9th, 2027/ }));
    expect(onChange).toHaveBeenCalledWith({ deadline: Date.UTC(2027, 0, 9) });
  });
});

it("is not called late once the request is done", () => {
  readOn("Europe/Paris", 20, 12);
  renderRow({ isDone: true });
  expect(screen.getByRole("button", { name: "Due: Jan 8" })).toHaveTextContent(
    "Jan 8"
  );
});

it("can be taken away", async () => {
  readOn("Europe/Paris", 4, 12);
  const user = renderRow();
  await user.click(screen.getByRole("button", { name: /^Due:/ }));
  await user.click(screen.getByRole("button", { name: "No date" }));
  expect(onChange).toHaveBeenCalledWith({ clearDeadline: true });
});
