import { afterEach, describe, expect, it, vi } from "vitest";
import { formatUptimeDay } from "@/features/status/lib/status-meta";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("formatUptimeDay", () => {
  it("labels a UTC uptime day with that day west of UTC", () => {
    vi.stubEnv("TZ", "America/Los_Angeles");

    expect(formatUptimeDay("2024-03-01")).toBe(
      new Date(2024, 2, 1).toLocaleDateString(undefined, {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    );
  });
});
