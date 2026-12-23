/// <reference types="vite/client" />
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { api } from "../../../_generated/api";
import type { Doc } from "../../../_generated/dataModel";
import { setupTest } from "../../../test.helpers";
import {
  insertMonitor,
  STATUS_TEST_USERS,
  setupStatusTest,
} from "../status_seed.fixture";

const NOW = Date.parse("2026-12-14T12:00:00Z");
const HOUR_MS = 3_600_000;

const setup = async (monitor: Partial<Doc<"statusMonitors">> = {}) => {
  const { member, organizationId, owner, t } = await setupStatusTest(
    setupTest({ authUsers: STATUS_TEST_USERS })
  );
  const monitorId = await t.run((ctx) =>
    insertMonitor(ctx, organizationId, monitor)
  );
  const setPaused = (paused: boolean) =>
    owner.mutation(api.status.monitors.setMonitorPaused, { monitorId, paused });
  const listed = async () => {
    const { monitors } = await member.query(api.status.monitors.listMonitors, {
      organizationId,
    });
    return monitors[0];
  };
  return { listed, member, monitorId, setPaused };
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
});

afterEach(() => {
  vi.useRealTimers();
});

describe("pausing a monitor", () => {
  test("remembers when it was paused, even when paused twice, and forgets on resume", async () => {
    const { listed, setPaused } = await setup();
    expect((await listed())?.pausedAt).toBeUndefined();

    vi.setSystemTime(NOW + HOUR_MS);
    await setPaused(true);
    vi.setSystemTime(NOW + 2 * HOUR_MS);
    await setPaused(true);
    expect(await listed()).toMatchObject({
      pausedAt: NOW + HOUR_MS,
      status: "paused",
    });

    await setPaused(false);
    const resumed = await listed();
    expect(resumed?.status).toBe("operational");
    expect(resumed?.pausedAt).toBeUndefined();
  });

  test("a monitor paused before the date was stored falls back to its last check", async () => {
    const { listed } = await setup({
      lastCheckedAt: NOW - 3 * HOUR_MS,
      status: "paused",
      updatedAt: NOW - HOUR_MS,
    });

    expect((await listed())?.pausedAt).toBe(NOW - 3 * HOUR_MS);
  });

  test("members cannot pause", async () => {
    const { member, monitorId } = await setup();

    await expect(
      member.mutation(api.status.monitors.setMonitorPaused, {
        monitorId,
        paused: true,
      })
    ).rejects.toThrow("Only admins can pause monitors");
  });
});
