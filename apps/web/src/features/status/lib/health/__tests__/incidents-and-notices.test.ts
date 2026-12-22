import { describe, expect, it } from "vitest";
import type { UptimeDay } from "@/components/status/uptime/uptime-days";
import {
  aMonitor,
  anIncident,
  monitorId,
} from "@/features/status/__tests__/monitor-fixture";
import {
  consequenceWords,
  emailedPeople,
  isTeamOnly,
} from "@/features/status/lib/health/audience-words";
import {
  deliveryWords,
  kindFromUrl,
} from "@/features/status/lib/health/channel-words";
import {
  groupByMonth,
  incidentOnDay,
} from "@/features/status/lib/health/incident-views";
import {
  fromLocalInput,
  newMaintenanceDraft,
  windowProblem,
} from "@/features/status/lib/health/maintenance-draft";

const dayOf = (date: string): UptimeDay => ({
  bucket: undefined,
  date,
  kind: "down",
});

describe("incidentOnDay", () => {
  const now = Date.UTC(2026, 11, 10);
  const short = anIncident({ resolvedAt: Date.UTC(2026, 11, 4, 10) });

  it("finds the incident that covers the day, for that monitor only", () => {
    const find = (date: string, id: string) =>
      incidentOnDay({
        day: dayOf(date),
        incidents: [short],
        monitorId: monitorId(id),
        now,
      });
    expect(find("2026-12-04", "monitor")).toBe(short);
    expect(find("2026-12-05", "monitor")).toBeUndefined();
    expect(find("2026-12-04", "other")).toBeUndefined();
  });

  it("counts an open incident until now, and one without services for all", () => {
    const open = anIncident({ affectedMonitorIds: [] });
    expect(
      incidentOnDay({
        day: dayOf("2026-12-07"),
        incidents: [open],
        monitorId: monitorId("other"),
        now,
      })
    ).toBe(open);
  });
});

describe("groupByMonth", () => {
  it("puts neighbours of one month together", () => {
    const months = groupByMonth([
      anIncident({ id: "a" }),
      anIncident({ id: "b" }),
      anIncident({ id: "c", startedAt: Date.UTC(2026, 10, 30, 23, 59) }),
    ]);
    expect(
      months.map(({ incidents, label }) => [label, incidents.length])
    ).toEqual([
      ["December 2026", 2],
      ["November 2026", 1],
    ]);
  });
});

describe("who hears about it", () => {
  const services = [
    aMonitor({ id: "open" }),
    aMonitor({ id: "hidden", isPublic: false }),
  ];

  it("says what publishing does, before it is published", () => {
    const audience = {
      channels: [{ kind: "slack", label: "#ops" } as const],
      followers: { count: 128, isCapped: false },
      isPublicNotice: true,
    };
    expect(consequenceWords(audience)).toBe(
      "Shows on the public page, emails 128 people, and posts to #ops."
    );
    expect(emailedPeople({ ...audience, isPublicNotice: false })).toBeNull();
    expect(
      consequenceWords({ ...audience, channels: [], isPublicNotice: false })
    ).toBe("Only your team sees this.");
  });

  it("stays in the team when only hidden services are picked", () => {
    expect(isTeamOnly(services, new Set([monitorId("hidden")]))).toBe(true);
    expect(
      isTeamOnly(services, new Set([monitorId("hidden"), monitorId("open")]))
    ).toBe(false);
    // Picking none means everything is affected.
    expect(isTeamOnly(services, new Set())).toBe(false);
  });
});

describe("alert channels", () => {
  it("reads the service from the address", () => {
    expect(kindFromUrl("https://hooks.slack.com/services/T/B/x")).toBe("slack");
    expect(kindFromUrl("https://discord.com/api/webhooks/1/x")).toBe("discord");
    expect(kindFromUrl("https://hooks.slack.com.evil.test/x")).toBe("webhook");
    expect(kindFromUrl("half an addr")).toBe("webhook");
  });

  it("never calls a failed alert sent", () => {
    const deliveredAt = Date.UTC(2026, 11, 4);
    expect(
      deliveryWords({ kind: "slack", lastDelivery: { deliveredAt } }).text
    ).toBe("Slack, last sent Dec 4");
    expect(
      deliveryWords({
        kind: "slack",
        lastDelivery: { deliveredAt, error: "404" },
      })
    ).toEqual({ hasFailed: true, text: "Last alert failed Dec 4" });
  });
});

describe("maintenance window", () => {
  it("starts at the next full hour and lasts one", () => {
    const now = new Date(2026, 11, 4, 10, 7).getTime();
    const draft = newMaintenanceDraft(now);
    expect(fromLocalInput(draft.startsAt)).toBe(
      new Date(2026, 11, 4, 11).getTime()
    );
    expect(windowProblem(draft)).toBeNull();
    expect(windowProblem({ ...draft, endsAt: draft.startsAt })).toBe(
      "ends-before-start"
    );
    expect(windowProblem({ ...draft, startsAt: "" })).toBe("missing");
  });
});
