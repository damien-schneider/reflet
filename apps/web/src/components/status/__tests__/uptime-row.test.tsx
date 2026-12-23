import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { UptimeBoard } from "@/components/status/uptime/uptime-board";
import type { UptimeBucket } from "@/components/status/uptime/uptime-days";
import { lastUtcDays } from "@/components/status/uptime/uptime-days";
import { UptimeRow } from "@/components/status/uptime/uptime-row";
import { useUptimeScrub } from "@/components/status/uptime/use-uptime-scrub";

const NOW = Date.parse("2026-12-14T10:00:00Z");
const OLD = Date.parse("2025-01-01T00:00:00Z");

const buckets: UptimeBucket[] = lastUtcDays("2026-12-14", 90).map((date) => ({
  checks: 288,
  date,
  downMs: 0,
  maintenanceChecks: 0,
  slowChecks: 0,
  slowMs: date === "2026-12-04" ? 9 * 60_000 : 0,
  trouble: null,
  upChecks: 288,
}));

function Board({ onOpenDay }: { onOpenDay?: () => void }) {
  const scrub = useUptimeScrub(90);
  return (
    <UptimeBoard scrub={scrub}>
      <UptimeRow
        buckets={buckets}
        createdAt={OLD}
        meta="89 ms"
        name="Public API"
        now="up"
        onOpenDay={onOpenDay}
        scrub={scrub}
      />
      <UptimeRow
        buckets={buckets.slice(-3).map((day) => ({ ...day, slowMs: 0 }))}
        createdAt={Date.parse("2026-12-12T09:00:00Z")}
        meta="142 ms"
        name="Dashboard"
        now="up"
        scrub={scrub}
      />
    </UptimeBoard>
  );
}

describe("UptimeRow", () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: NOW, toFake: ["Date"] });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("is one tab stop per service, read day by day with the arrow keys", async () => {
    const onOpenDay = vi.fn();
    render(<Board onOpenDay={onOpenDay} />);
    const strip = screen.getByRole("slider", {
      name: "Uptime by day, Public API",
    });
    expect(strip).toHaveAttribute(
      "aria-valuetext",
      "Dec 14, No trouble, 100% uptime"
    );
    await userEvent.tab();
    expect(strip).toHaveFocus();
    await userEvent.keyboard("{PageDown}{ArrowLeft}{ArrowLeft}{ArrowLeft}");
    expect(strip).toHaveAttribute(
      "aria-valuetext",
      "Dec 4, Slow for about 9 min, 100% uptime"
    );
    await userEvent.keyboard("{Enter}");
    expect(onOpenDay).toHaveBeenCalledWith(
      expect.objectContaining({ date: "2026-12-04" })
    );
  });

  it("reads the same day on every row, and goes back with Escape", async () => {
    render(<Board />);
    expect(screen.getByText("Since Dec 12 · 142 ms")).toBeVisible();
    await userEvent.tab();
    await userEvent.keyboard("{Home}");
    expect(screen.getByText("No trouble")).toBeVisible();
    expect(screen.getByText("Not checked")).toBeVisible();
    await userEvent.keyboard("{Escape}");
    expect(screen.getByText("89 ms")).toBeVisible();
  });

  it("follows the pointer and lets go when it leaves", () => {
    render(<Board />);
    const strip = screen.getByRole("slider", {
      name: "Uptime by day, Public API",
    });
    vi.spyOn(strip, "getBoundingClientRect").mockReturnValue(
      new DOMRect(0, 0, 890, 24)
    );
    fireEvent.pointerMove(strip, { clientX: 790, pointerType: "mouse" });
    expect(screen.getAllByText("Dec 4").length).toBeGreaterThan(0);
    fireEvent.pointerLeave(strip, { pointerType: "mouse" });
    expect(screen.queryByText("Dec 4")).not.toBeInTheDocument();
  });

  it("says so when nothing was checked yet, but not while the days load", () => {
    function Empty({ isLoading = false }: { isLoading?: boolean }) {
      const scrub = useUptimeScrub(30);
      return (
        <UptimeRow
          buckets={isLoading ? undefined : []}
          createdAt={NOW}
          name="New"
          now="none"
          scrub={scrub}
        />
      );
    }
    const { rerender } = render(<Empty isLoading />);
    expect(screen.getByText("New")).toBeVisible();
    expect(screen.queryByText("No checks yet")).not.toBeInTheDocument();
    rerender(<Empty />);
    expect(screen.getByText("No checks yet")).toBeVisible();
  });

  it("says whether its name has unfolded something under the row", async () => {
    const onOpen = vi.fn();
    function Service({ isOpen }: { isOpen: boolean }) {
      const scrub = useUptimeScrub(30);
      return (
        <UptimeRow
          buckets={buckets}
          createdAt={OLD}
          isOpen={isOpen}
          name="Public API"
          now="none"
          onOpen={onOpen}
          scrub={scrub}
        />
      );
    }
    const { rerender } = render(<Service isOpen={false} />);
    const name = screen.getByRole("button", { name: "Public API" });
    expect(name).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(name);
    expect(onOpen).toHaveBeenCalledOnce();
    rerender(<Service isOpen />);
    expect(name).toHaveAttribute("aria-expanded", "true");
  });
});
