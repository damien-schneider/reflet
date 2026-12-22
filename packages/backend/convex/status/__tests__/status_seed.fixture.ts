import type { Doc, Id } from "../../_generated/dataModel";
import type { MutationCtx } from "../../_generated/server";
import { seedOrganization } from "../../test.fixtures";
import type { TestContext } from "../../test.helpers";

const OWNER = { _id: "user_owner", email: "owner@example.com" };
const MEMBER = { _id: "user_member", email: "member@example.com" };
const OUTSIDER = { _id: "user_outsider", email: "outsider@example.com" };

export const STATUS_TEST_USERS = [OWNER, MEMBER, OUTSIDER];

/** The Acme workspace with an owner and a member, next to a workspace the outsider owns. */
export const setupStatusTest = async (t: TestContext) => {
  const ids = await t.run(async (ctx) => {
    const organizationId = await seedOrganization(ctx);
    const otherOrganizationId = await seedOrganization(ctx, {
      name: "Other",
      slug: "other",
    });
    const memberships = [
      { organizationId, role: "owner" as const, userId: OWNER._id },
      { organizationId, role: "member" as const, userId: MEMBER._id },
      {
        organizationId: otherOrganizationId,
        role: "owner" as const,
        userId: OUTSIDER._id,
      },
    ];
    for (const membership of memberships) {
      await ctx.db.insert("organizationMembers", {
        createdAt: Date.now(),
        ...membership,
      });
    }
    return { organizationId, otherOrganizationId };
  });
  const as = ({ _id }: typeof OWNER) =>
    t.withIdentity({ sessionId: _id, subject: _id });
  return {
    ...ids,
    member: as(MEMBER),
    outsider: as(OUTSIDER),
    owner: as(OWNER),
    t,
  };
};

export const insertMonitor = (
  ctx: MutationCtx,
  organizationId: Id<"organizations">,
  overrides: Partial<Doc<"statusMonitors">> = {}
): Promise<Id<"statusMonitors">> =>
  ctx.db.insert("statusMonitors", {
    alertThreshold: 3,
    checkIntervalMinutes: 5,
    consecutiveFailures: 0,
    createdAt: Date.now(),
    isPublic: true,
    name: "API",
    organizationId,
    status: "operational",
    updatedAt: Date.now(),
    url: "https://api.example.com/health",
    ...overrides,
  });

export const insertIncident = async (
  ctx: MutationCtx,
  organizationId: Id<"organizations">,
  overrides: Partial<Doc<"statusIncidents">> = {}
): Promise<Id<"statusIncidents">> => {
  const startedAt = overrides.startedAt ?? Date.now();
  const status = overrides.status ?? "resolved";
  const incidentId = await ctx.db.insert("statusIncidents", {
    affectedMonitorIds: [],
    autoDetected: false,
    createdAt: startedAt,
    organizationId,
    severity: "minor",
    startedAt,
    status,
    title: "Delayed responses",
    updatedAt: startedAt,
    ...overrides,
  });
  await ctx.db.insert("statusIncidentUpdates", {
    createdAt: startedAt,
    incidentId,
    message: "Some requests take longer than one second.",
    organizationId,
    status: "investigating",
  });
  return incidentId;
};
