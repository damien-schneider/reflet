import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { IncidentView } from "@/components/status/incident/incident-format";
import {
  affectedWords,
  durationWords,
  noticeWords,
} from "@/components/status/incident/incident-format";
import { IncidentItem } from "@/components/status/incident/incident-item";

const START = Date.parse("2026-12-04T09:10:00Z");
const MINUTE = 60_000;

const incident: IncidentView = {
  affected: ["Public API"],
  openedBy: "Public API",
  resolvedAt: START + 9 * MINUTE,
  severity: "minor",
  startedAt: START,
  status: "resolved",
  title: "Delayed API responses",
  updates: [
    {
      createdAt: START,
      message: "Requests are slow.",
      status: "investigating",
    },
    {
      createdAt: START + 9 * MINUTE,
      message: "Back to normal.",
      status: "resolved",
    },
  ],
};

describe("incident words", () => {
  it("rounds to one unit", () => {
    expect(
      [10_000, 9 * MINUTE, 90 * MINUTE, 300 * MINUTE, 4000 * MINUTE].map(
        durationWords
      )
    ).toEqual(["1 minute", "9 minutes", "90 minutes", "5 hours", "3 days"]);
    expect(affectedWords([])).toBe("All services");
    expect(affectedWords(["API", "Dashboard", "Widget"])).toBe(
      "API, Dashboard, and Widget"
    );
  });

  it("never claims an email that was not sent", () => {
    expect(noticeWords({ isResolved: true })).toBe(
      "Resolved before subscribers were emailed"
    );
    expect(noticeWords({ isResolved: false })).toBeNull();
    expect(
      noticeWords({ count: 0, isResolved: false, sentAt: START })
    ).toBeNull();
    expect(noticeWords({ isResolved: true, sentAt: START })).toBe(
      "Subscribers emailed at 09:10 UTC"
    );
    expect(noticeWords({ count: 1280, isResolved: true, sentAt: START })).toBe(
      "1,280 subscribers emailed at 09:10 UTC"
    );
    expect(noticeWords({ count: 1, isResolved: true, sentAt: START })).toBe(
      "1 subscriber emailed at 09:10 UTC"
    );
  });
});

describe("IncidentItem", () => {
  it("tells the story newest first and says who opened it", () => {
    render(<IncidentItem incident={incident} isOpen now={START} />);
    expect(
      screen.getByText("after 9 minutes · Minor · Public API")
    ).toBeVisible();
    const updates = screen.getAllByRole("listitem");
    expect(updates[0]).toHaveTextContent("Resolved09:19 UTCBack to normal.");
    expect(updates[1]).toHaveTextContent("Opened by the Public API monitor");
  });

  it("opens from its title, without the severity for customers", async () => {
    const onToggle = vi.fn();
    render(
      <IncidentItem
        incident={incident}
        isOpen={false}
        now={START}
        onToggle={onToggle}
        showSeverity={false}
      />
    );
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
    expect(screen.queryByText(/Minor/)).not.toBeInTheDocument();
    const title = screen.getByRole("button", { name: "Delayed API responses" });
    expect(title).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(title);
    expect(onToggle).toHaveBeenCalled();
  });
});
