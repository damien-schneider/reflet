/// <reference types="vite/client" />
import { describe, expect, test } from "vitest";
import { api } from "../../../_generated/api";
import { seedOrganization } from "../../../test.fixtures";
import { setupTest } from "../../../test.helpers";

const ADMIN = { _id: "user_admin", email: "admin@example.com" };

const setup = async () => {
  const t = setupTest({ authUsers: [ADMIN] });
  const organizationId = await t.run(async (ctx) => {
    const orgId = await seedOrganization(ctx);
    await ctx.db.insert("organizationMembers", {
      createdAt: Date.now(),
      organizationId: orgId,
      role: "owner",
      userId: ADMIN._id,
    });
    return orgId;
  });
  const admin = t.withIdentity({ sessionId: ADMIN._id, subject: ADMIN._id });
  const addMonitor = async (name: string, groupName?: string) => {
    const monitorId = await admin.mutation(api.status.monitors.createMonitor, {
      name,
      organizationId,
      url: `https://${name.toLowerCase()}.example.com/`,
    });
    if (groupName) {
      await admin.mutation(api.status.monitors.updateMonitor, {
        groupName,
        monitorId,
      });
    }
    return monitorId;
  };
  const listedNames = async () =>
    (
      await admin.query(api.status.monitors.listMonitors, { organizationId })
    ).monitors.map((monitor) => monitor.name);
  return { addMonitor, admin, listedNames, organizationId };
};

describe("reorderMonitors", () => {
  test("saves the order of groups and of monitors within them", async () => {
    const { addMonitor, admin, listedNames, organizationId } = await setup();
    const website = await addMonitor("Website");
    const apiMonitor = await addMonitor("Api", "Backend");
    const queue = await addMonitor("Queue", "Backend");
    const docs = await addMonitor("Docs", "Content");

    await admin.mutation(api.status.reorder.reorderMonitors, {
      groups: [
        { groupName: null, monitorIds: [website] },
        { groupName: "Content", monitorIds: [docs] },
        { groupName: "Backend", monitorIds: [queue, apiMonitor] },
      ],
      organizationId,
    });

    expect(await listedNames()).toEqual(["Website", "Docs", "Queue", "Api"]);
  });

  test("refuses an order built from a stale grouping", async () => {
    const { addMonitor, admin, organizationId } = await setup();
    const docs = await addMonitor("Docs", "Content");

    await expect(
      admin.mutation(api.status.reorder.reorderMonitors, {
        groups: [{ groupName: null, monitorIds: [docs] }],
        organizationId,
      })
    ).rejects.toThrow("The monitor list changed");
  });
});
