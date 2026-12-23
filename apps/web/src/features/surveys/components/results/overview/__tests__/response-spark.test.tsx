import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ResponseSpark } from "@/features/surveys/components/results/overview/response-spark";

const DAYS = [
  { count: 2, date: "2026-12-20", isRecent: false },
  { count: 0, date: "2026-12-21", isRecent: true },
  { count: 5, date: "2026-12-22", isRecent: true },
];

describe("ResponseSpark", () => {
  it("gives the value of every day, not only the busiest", () => {
    render(<ResponseSpark days={DAYS} />);
    const list = screen.getByRole("list", {
      name: "Responses per day in the last 3 days. The busiest was Dec 22 with 5.",
    });
    expect(
      within(list)
        .getAllByRole("listitem")
        .map((day) => day.textContent)
    ).toEqual([
      "Dec 20: 2 responses",
      "Dec 21: 0 responses",
      "Dec 22: 5 responses",
    ]);
  });

  it("says so when nobody answered", () => {
    render(<ResponseSpark days={DAYS.map((day) => ({ ...day, count: 0 }))} />);
    expect(
      screen.getByRole("list", { name: "No responses in the last 3 days." })
    ).toBeInTheDocument();
  });
});
