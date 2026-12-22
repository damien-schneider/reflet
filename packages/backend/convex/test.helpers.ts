/// <reference types="vite/client" />

import rateLimiterTest from "@convex-dev/rate-limiter/test";
import resendTest from "@convex-dev/resend/test";
import { defineSchema, queryGeneric } from "convex/server";
import { v } from "convex/values";
import type { TestConvex } from "convex-test";
import { convexTest } from "convex-test";
import { onTestFinished, vi } from "vitest";
import schema from "./schema";

const MAX_DRAIN_ROUNDS = 50;

/**
 * Transactions pin their clock at or after the last write, so a function they
 * schedule can become due a few milliseconds past the faked wall clock.
 */
export const SCHEDULER_SLACK_MS = 100;

export const modules = import.meta.glob("./**/*.*s");

export interface AuthTestUser {
  _id: string;
  email: string;
  emailVerified?: boolean;
  image?: string;
  name?: string;
  sessionsUpdatedAt?: number[];
}

interface TestOptions {
  authUsers?: AuthTestUser[];
  enforceTransactionLimits?: boolean;
  /** Fails a function that reads more documents than this in one go. */
  maxDocumentsRead?: number;
  stripeSubscriptionStatus?: string | null;
}

const createStripeModules = (subscriptionStatus: string | null) => ({
  "./_generated/api.ts": () => Promise.resolve({}),
  "./public.ts": () =>
    Promise.resolve({
      listInvoicesByOrgId: queryGeneric({
        args: { orgId: v.string() },
        handler: () => [],
      }),
      listSubscriptionsByOrgId: queryGeneric({
        args: { orgId: v.string() },
        handler: () =>
          subscriptionStatus === null
            ? []
            : [
                {
                  cancelAtPeriodEnd: false,
                  currentPeriodEnd: 0,
                  priceId: "price_test",
                  status: subscriptionStatus,
                  stripeCustomerId: "cus_test",
                  stripeSubscriptionId: "sub_test",
                },
              ],
      }),
    }),
});

const findAuthRecord = (
  users: AuthTestUser[],
  args: { model: string; where: { field: string; value: unknown }[] }
) => {
  const [condition] = args.where;
  const user = users.find((candidate) =>
    condition?.field === "email"
      ? candidate.email === condition.value
      : candidate._id === condition?.value
  );
  if (!user) {
    return null;
  }
  if (args.model === "session") {
    return {
      _id: user._id,
      expiresAt: Number.MAX_SAFE_INTEGER,
      userId: user._id,
    };
  }
  return user;
};

const createAuthModules = (users: AuthTestUser[]) => ({
  "./_generated/api.ts": () => Promise.resolve({}),
  "./adapter.ts": () =>
    Promise.resolve({
      findMany: queryGeneric({
        args: {
          model: v.literal("session"),
          paginationOpts: v.any(),
          sortBy: v.any(),
          where: v.array(
            v.object({
              field: v.string(),
              operator: v.string(),
              value: v.string(),
            })
          ),
        },
        handler: (_ctx, args) => {
          const user = users.find(({ _id }) => _id === args.where[0]?.value);
          return {
            continueCursor: "",
            isDone: true,
            page: (user?.sessionsUpdatedAt ?? []).map((updatedAt) => ({
              updatedAt,
            })),
          };
        },
      }),
      findOne: queryGeneric({
        args: { model: v.string(), where: v.any() },
        handler: (_ctx, args) => findAuthRecord(users, args),
      }),
    }),
});

const hasDueScheduledFunctions = async (test: TestConvex<typeof schema>) => {
  const jobs = await test.run((ctx) =>
    ctx.db.system.query("_scheduled_functions").collect()
  );
  const now = Date.now();
  return jobs.some(
    (job) =>
      (job.state.kind === "pending" || job.state.kind === "inProgress") &&
      job.scheduledTime <= now
  );
};

const letTimersFire = async () => {
  if (vi.isFakeTimers()) {
    await vi.runOnlyPendingTimersAsync();
    return;
  }
  await new Promise<void>((resolve) => {
    setTimeout(resolve, 0);
  });
};

// Scheduled work still running when a test file ends logs after the worker
// closes, which Vitest reports as an unhandled teardown error.
const drainDueScheduledFunctions = async (test: TestConvex<typeof schema>) => {
  for (let round = 0; round < MAX_DRAIN_ROUNDS; round++) {
    if (!(await hasDueScheduledFunctions(test))) {
      return;
    }
    await letTimersFire();
    await test.finishInProgressScheduledFunctions();
  }
};

export const setupTest = ({
  authUsers = [],
  stripeSubscriptionStatus = null,
  enforceTransactionLimits = false,
  maxDocumentsRead,
}: TestOptions = {}) => {
  const test = convexTest({
    modules,
    schema,
    transactionLimits: maxDocumentsRead
      ? { documentsRead: maxDocumentsRead }
      : enforceTransactionLimits,
  });
  test.registerComponent(
    "stripe",
    defineSchema({}),
    createStripeModules(stripeSubscriptionStatus)
  );
  test.registerComponent(
    "betterAuth",
    defineSchema({}),
    createAuthModules(authUsers)
  );
  rateLimiterTest.register(test);
  resendTest.register(test, "resend");
  resendTest.register(test, "supportResend");
  onTestFinished(() => drainDueScheduledFunctions(test));
  return test;
};

export type TestContext = ReturnType<typeof setupTest>;
