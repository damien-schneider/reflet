import { act, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RelativeAge } from "@/components/list/relative-age";
import { formatRelativeAge } from "@/components/list/relative-age-format";

const NOW = Date.UTC(2026, 11, 22, 12, 0, 0);
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

describe("formatRelativeAge", () => {
  it.each([
    [30_000, "now", "just now"],
    [-5 * MINUTE, "now", "just now"],
    [5 * MINUTE, "5m", "5 minutes ago"],
    [2 * HOUR, "2h", "2 hours ago"],
    [23.9 * HOUR, "23h", "23 hours ago"],
    [DAY, "1d", "1 day ago"],
    [13 * DAY, "1w", "1 week ago"],
    [15 * DAY, "2w", "2 weeks ago"],
    [36 * DAY, "1mo", "1 month ago"],
    [800 * DAY, "2y", "2 years ago"],
  ])("reads %i ms ago as %s", (elapsed, short, long) => {
    expect(formatRelativeAge(NOW - elapsed, NOW)).toEqual({ long, short });
  });
});

describe("RelativeAge", () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: NOW });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("shows the short age, says the long one and keeps the date", () => {
    const at = NOW - 2 * HOUR;
    const { container } = render(<RelativeAge at={at} />);
    const time = container.querySelector("time");

    expect(time).toHaveAttribute("datetime", new Date(at).toISOString());
    expect(time?.getAttribute("title")).toContain("December 22, 2026");
    expect(screen.getByText("2h")).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByText("2 hours ago")).toBeInTheDocument();
  });

  it("says the long age to everyone inside a sentence", () => {
    render(<RelativeAge at={NOW - 5 * MINUTE} inSentence />);
    expect(screen.getByText("5 minutes ago")).not.toHaveClass("sr-only");
    expect(screen.queryByText("5m")).not.toBeInTheDocument();
  });

  it("grows older while the page stays open", () => {
    render(<RelativeAge at={NOW - 5 * MINUTE} />);

    act(() => {
      vi.advanceTimersByTime(3 * MINUTE);
    });

    expect(screen.getByText("8m")).toBeInTheDocument();
  });

  it("renders a date on the server, where the reader's clock is unknown", () => {
    const html = renderToString(<RelativeAge at={NOW - 2 * HOUR} />);

    expect(html).toContain("Dec 22, 2026");
    expect(html).not.toContain("2h");
  });
});
