/// <reference types="vite/client" />
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { api } from "../../../_generated/api";
import type { Id } from "../../../_generated/dataModel";
import type { TestContext } from "../../../test.helpers";
import { SCHEDULER_SLACK_MS, setupTest } from "../../../test.helpers";
import { STATUS_TEST_USERS, setupStatusTest } from "../status_seed.fixture";

const setup = async () => {
  const seeded = await setupStatusTest(
    setupTest({ authUsers: STATUS_TEST_USERS })
  );
  const addSubscribers = (
    organizationId: Id<"organizations">,
    count: number,
    confirmationToken?: string
  ) =>
    seeded.t.run(async (ctx) => {
      for (let index = 0; index < count; index++) {
        const name = `${confirmationToken ?? "confirmed"}-${index}`;
        await ctx.db.insert("statusSubscribers", {
          confirmationToken: confirmationToken && name,
          email: `${name}@example.com`,
          organizationId,
          subscribedAt: Date.now(),
          unsubscribeToken: `unsubscribe-${organizationId}-${name}`,
        });
      }
    });
  return { ...seeded, addSubscribers };
};

/** Runs the fan-out and its two pages of subscribers, not the emails themselves. */
const settle = async (t: TestContext) => {
  for (const _hop of ["fan out", "first page", "second page"]) {
    vi.advanceTimersByTime(SCHEDULER_SLACK_MS);
    await t.finishInProgressScheduledFunctions();
  }
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal(
    "fetch",
    vi.fn(() => Promise.resolve(new Response("{}")))
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("status page followers", () => {
  test("only confirmed addresses of this workspace count", async () => {
    const { addSubscribers, member, organizationId, otherOrganizationId } =
      await setup();
    await addSubscribers(organizationId, 3);
    await addSubscribers(organizationId, 2, "pending");
    await addSubscribers(otherOrganizationId, 4);

    expect(
      await member.query(api.status.subscriptions.getConfirmedSubscriberCount, {
        organizationId,
      })
    ).toEqual({ count: 3, isCapped: false });
  });

  test("the count is for the team only", async () => {
    const { organizationId, outsider, t } = await setup();
    const count = api.status.subscriptions.getConfirmedSubscriberCount;

    await expect(outsider.query(count, { organizationId })).rejects.toThrow(
      "access"
    );
    await expect(t.query(count, { organizationId })).rejects.toThrow();
  });

  test("an incident remembers how many people its first notice went to", async () => {
    const { addSubscribers, member, organizationId, owner, t } = await setup();
    await addSubscribers(organizationId, 101);
    await addSubscribers(organizationId, 5, "pending");
    const notifiedCount = async () => {
      const incidents = await member.query(
        api.status.incidents.getActiveIncidents,
        { organizationId }
      );
      return incidents[0]?.subscribersNotifiedCount;
    };

    const incidentId = await owner.mutation(
      api.status.incidents.createIncident,
      {
        affectedMonitorIds: [],
        message: "We are looking into it.",
        organizationId,
        severity: "major",
        title: "Slow API",
      }
    );
    await settle(t);
    expect(await notifiedCount()).toBe(101);

    await owner.mutation(api.status.incidents.postIncidentUpdate, {
      incidentId,
      message: "Found the cause.",
      status: "identified",
    });
    await settle(t);
    expect(await notifiedCount()).toBe(101);
  });
});

describe("subscription links", () => {
  test("say which product they are about", async () => {
    const { addSubscribers, organizationId, t } = await setup();
    await addSubscribers(organizationId, 1, "pending");

    expect(
      await t.mutation(api.status.subscriptions.confirm, { token: "pending-0" })
    ).toEqual({
      organizationName: "Acme",
      statusPageUrl: expect.stringMatching(/\/acme\/status$/),
    });
    expect(
      await t.mutation(api.status.subscriptions.unsubscribe, {
        token: `unsubscribe-${organizationId}-pending-0`,
      })
    ).toEqual({ organizationName: "Acme", success: true });
  });

  test("a used or unknown link confirms nothing and names nobody", async () => {
    const { t } = await setup();

    await expect(
      t.mutation(api.status.subscriptions.confirm, { token: "unknown" })
    ).rejects.toThrow("Invalid or expired confirmation link");
    expect(
      await t.mutation(api.status.subscriptions.unsubscribe, {
        token: "unknown",
      })
    ).toEqual({ organizationName: null, success: false });
  });
});
