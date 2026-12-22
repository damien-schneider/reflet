import { describe, expect, it } from "vitest";
import type { PublicStatus } from "@/features/portal/status/status-words";
import {
  serviceNow,
  serviceWords,
  statusHeadline,
} from "@/features/portal/status/status-words";

const NOW = 1_800_000_000_000;
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

const service = (overrides: Record<string, unknown> = {}) => ({
  _id: "m",
  isSlow: false,
  lastCheckedAt: NOW - MINUTE,
  name: "API",
  status: "operational" as const,
  ...overrides,
});

const status = (overrides: Record<string, unknown> = {}) =>
  ({
    activeIncidents: [],
    lastCheckedAt: NOW - MINUTE,
    maintenances: [],
    monitorGroups: [{ monitors: [service()], name: null }],
    overallStatus: "operational",
    ...overrides,
  }) as unknown as PublicStatus;

const withServices = (...services: Record<string, unknown>[]) =>
  status({ monitorGroups: [{ monitors: services.map(service), name: null }] });

describe("statusHeadline", () => {
  it("is green only while the checks are fresh", () => {
    expect(statusHeadline(status(), NOW)).toEqual({
      mark: "fine",
      title: "All systems operational",
    });
    expect(
      statusHeadline(status({ lastCheckedAt: NOW - 4 * HOUR }), NOW).mark
    ).toBe("unknown");
    expect(statusHeadline(status({ lastCheckedAt: null }), NOW).title).toBe(
      "Waiting for the first check"
    );
  });

  it("names the service that is in trouble", () => {
    const headline = statusHeadline(
      withServices(
        { name: "Exports", status: "major_outage" },
        { name: "API" }
      ),
      NOW
    );
    expect(headline.mark).toBe("down");
    expect(headline.title).toContain("Exports");
  });

  it("does not say all is well while an incident is open", () => {
    expect(statusHeadline(status({ activeIncidents: [{}] }), NOW).title).toBe(
      "We’re working on an incident"
    );
  });
});

describe("one service", () => {
  it("says nothing while it is fine", () => {
    expect(serviceWords(service(), NOW)).toBeUndefined();
    expect(serviceNow(service(), NOW)).toBe("up");
  });

  it("tells slow from failing, though both are degraded", () => {
    const slow = service({ isSlow: true, status: "degraded" });
    const failing = service({ status: "degraded" });
    expect([serviceWords(slow, NOW), serviceNow(slow, NOW)]).toEqual([
      "Slow",
      "slow",
    ]);
    expect([serviceWords(failing, NOW), serviceNow(failing, NOW)]).toEqual([
      "Having trouble",
      "down",
    ]);
  });

  it("claims nothing without a recent check", () => {
    const old = service({ lastCheckedAt: NOW - 5 * HOUR });
    expect(serviceWords(old, NOW)).toBe("Not checked lately");
    expect(serviceNow(old, NOW)).toBe("none");
  });
});
