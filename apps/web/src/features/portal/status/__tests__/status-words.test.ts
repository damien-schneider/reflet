import { describe, expect, it } from "vitest";
import type { PublicStatus } from "@/features/portal/status/status-words";
import {
  serviceStanding,
  statusHeadline,
  updatedWords,
} from "@/features/portal/status/status-words";

const NOW = 1_800_000_000_000;
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

const service = (overrides: Record<string, unknown> = {}) => ({
  _id: "m",
  incidentSeverity: null,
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
    expect(serviceStanding(service(), NOW)).toEqual({ now: "up" });
  });

  it("tells slow from failing, though both are degraded", () => {
    expect(
      serviceStanding(service({ isSlow: true, status: "degraded" }), NOW)
    ).toEqual({ now: "slow", words: "Slow" });
    expect(serviceStanding(service({ status: "degraded" }), NOW)).toEqual({
      now: "down",
      words: "Having trouble",
    });
  });

  it("claims nothing without a recent check", () => {
    const old = service({ lastCheckedAt: NOW - 5 * HOUR });
    expect(serviceStanding(old, NOW)).toEqual({
      now: "none",
      words: "Not checked lately",
    });
    // The uptime figure already says "No checks yet".
    expect(serviceStanding(service({ lastCheckedAt: null }), NOW)).toEqual({
      now: "none",
    });
  });
});

describe("a service named by an open incident", () => {
  it.each([
    ["critical", "major_outage", { now: "down", words: "Down" }],
    ["major", "degraded", { now: "down", words: "Having trouble" }],
    ["minor", "degraded", { now: "slow", words: "Having trouble" }],
  ])(
    "stands by a %s incident while its checks pass",
    (incidentSeverity, status, standing) => {
      expect(
        serviceStanding(service({ incidentSeverity, status }), NOW)
      ).toEqual(standing);
    }
  );

  it("does not wait for a check to be recent", () => {
    const old = service({
      incidentSeverity: "major",
      lastCheckedAt: NOW - 5 * HOUR,
      status: "degraded",
    });
    expect(serviceStanding(old, NOW).words).toBe("Having trouble");
  });

  it("says slow when that is what a minor incident is about", () => {
    const slow = { isSlow: true, status: "degraded" };
    expect(
      serviceStanding(service({ ...slow, incidentSeverity: "minor" }), NOW)
        .words
    ).toBe("Slow");
    expect(
      serviceStanding(service({ ...slow, incidentSeverity: "major" }), NOW)
        .words
    ).toBe("Having trouble");
  });

  it("is what the title of the page says too", () => {
    expect(
      statusHeadline(
        withServices(
          { incidentSeverity: "minor", name: "Exports", status: "degraded" },
          { name: "API" }
        ),
        NOW
      )
    ).toEqual({ mark: "slow", title: "Exports is having trouble" });
  });
});

describe("updatedWords", () => {
  it("counts an incident post as an update, not only a check", () => {
    expect(updatedWords({ lastUpdatedAt: NOW - 2 * MINUTE }, NOW)).toBe(
      "Updated 2 minutes ago"
    );
    expect(updatedWords({ lastUpdatedAt: null }, NOW)).toBeNull();
  });
});
