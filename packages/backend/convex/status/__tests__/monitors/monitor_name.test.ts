/// <reference types="vite/client" />
import { describe, expect, test } from "vitest";
import { api } from "../../../_generated/api";
import type { Doc } from "../../../_generated/dataModel";
import { setupTest } from "../../../test.helpers";
import {
  insertMonitor,
  STATUS_TEST_USERS,
  setupStatusTest,
} from "../status_seed.fixture";

const { createMonitor, updateMonitor } = api.status.monitors;
const NO_ADDRESS = /^Visitors read this name\./;

const setup = async () => {
  const { organizationId, owner, t } = await setupStatusTest(
    setupTest({ authUsers: STATUS_TEST_USERS })
  );
  const add = (monitor: { isPublic?: boolean; name: string }) =>
    owner.mutation(createMonitor, {
      organizationId,
      url: "https://api.acme.test/health",
      ...monitor,
    });
  const seed = (monitor: Partial<Doc<"statusMonitors">>) =>
    t.run((ctx) => insertMonitor(ctx, organizationId, monitor));
  const read = (monitorId: Doc<"statusMonitors">["_id"]) =>
    t.run((ctx) => ctx.db.get(monitorId));
  return { add, owner, read, seed };
};

/** What the person reads, which production only shows for a ConvexError. */
const refusalOf = async (refused: Promise<unknown>): Promise<unknown> => {
  try {
    await refused;
  } catch (error) {
    return error instanceof Error && "data" in error ? error.data : error;
  }
};

describe("the name of a monitor", () => {
  test("a new monitor stays inside the team until somebody publishes it", async () => {
    const { add, read } = await setup();
    const monitor = await read(await add({ name: "api.acme.test" }));
    expect(monitor).toMatchObject({ isPublic: false, name: "api.acme.test" });
  });

  test.each([
    "api.acme.test",
    "https://api.acme.test/health",
    "Acme https://api.acme.test",
    "api.acme.test:8443/health?key=1",
    "localhost:3000",
    "10.0.0.12",
  ])("%s can’t be the public name", async (name) => {
    const { add, owner, read, seed } = await setup();
    expect(await refusalOf(add({ isPublic: true, name }))).toMatch(NO_ADDRESS);

    const hidden = await seed({ isPublic: false, name });
    expect(
      await refusalOf(
        owner.mutation(updateMonitor, { isPublic: true, monitorId: hidden })
      )
    ).toMatch(NO_ADDRESS);
    const shown = await seed({ name: "API" });
    expect(
      await refusalOf(owner.mutation(updateMonitor, { monitorId: shown, name }))
    ).toMatch(NO_ADDRESS);
    expect(await read(shown)).toMatchObject({ isPublic: true, name: "API" });
  });

  test.each(["API", "API v2.10", "Web app (EU)", "Checkout / payments"])(
    "%s can be",
    async (name) => {
      const { add, read } = await setup();
      expect(await read(await add({ isPublic: true, name }))).toMatchObject({
        isPublic: true,
        name,
      });
    }
  );

  test("a monitor that was public under its address keeps working", async () => {
    const { owner, read, seed } = await setup();
    const monitorId = await seed({ name: "api.acme.test" });
    await owner.mutation(updateMonitor, {
      alertThreshold: 5,
      isPublic: true,
      monitorId,
      name: "api.acme.test",
    });
    expect(await read(monitorId)).toMatchObject({
      alertThreshold: 5,
      isPublic: true,
      name: "api.acme.test",
    });
  });
});
