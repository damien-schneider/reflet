import type { Infer } from "convex/values";
import { v } from "convex/values";
import { internal } from "../_generated/api";
import type { ActionCtx } from "../_generated/server";
import { action, internalMutation } from "../_generated/server";
import { requireOrgAdmin } from "../shared/access";
import { assertPublicHttpUrl } from "../shared/outbound/public_fetch";
import { rateLimiter } from "../shared/rate_limits";
import { probeMonitor } from "./healthCheck";
import {
  assertKeywordExpectsSuccess,
  parseBodyKeyword,
  parseExpectedStatusCodes,
} from "./lib/monitors/monitorInput";
import type { ProbeResult, ProbeTarget } from "./lib/monitors/probe";
import { probeTargetFields } from "./lib/monitors/probe";
import { failureReasonOf } from "./lib/monitors/recentChecks";

const monitorTestResult = v.object({
  /** Why the check would fail, as it would be written on a real check. */
  failureReason: v.union(v.string(), v.null()),
  isUp: v.boolean(),
  responseTimeMs: v.union(v.number(), v.null()),
  statusCode: v.union(v.number(), v.null()),
});

export const allowMonitorTest = internalMutation({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    await requireOrgAdmin(ctx, args.organizationId, "test monitors");
    await rateLimiter.limit(ctx, "monitorTestPerOrg", {
      key: args.organizationId,
      throws: true,
    });
    return null;
  },
  returns: v.null(),
});

const probe = (
  ctx: ActionCtx,
  target: ProbeTarget
): Promise<ProbeResult | null> =>
  target.bodyKeyword === undefined
    ? probeMonitor(target)
    : ctx.runAction(internal.status.keywordProbe.probeKeyword, {
        bodyKeyword: target.bodyKeyword,
        expectedStatusCodes: target.expectedStatusCodes,
        url: target.url,
      });

/**
 * Checks a URL once, exactly like the scheduled checks, before a monitor for it
 * is saved. `null`: the address could not be looked up right now, which says
 * nothing about the service.
 */
export const testMonitor = action({
  args: { ...probeTargetFields, organizationId: v.id("organizations") },
  handler: async (
    ctx,
    { organizationId, ...target }
  ): Promise<Infer<typeof monitorTestResult> | null> => {
    assertPublicHttpUrl(target.url);
    const bodyKeyword = parseBodyKeyword(target.bodyKeyword);
    const expectedStatusCodes = parseExpectedStatusCodes(
      target.expectedStatusCodes
    );
    assertKeywordExpectsSuccess({ bodyKeyword, expectedStatusCodes });
    await ctx.runMutation(internal.status.monitorTest.allowMonitorTest, {
      organizationId,
    });
    const result = await probe(ctx, {
      ...target,
      bodyKeyword,
      expectedStatusCodes,
    });
    return result
      ? {
          failureReason: failureReasonOf(result),
          isUp: result.isUp,
          responseTimeMs: result.responseTimeMs,
          statusCode: result.statusCode ?? null,
        }
      : null;
  },
  returns: v.union(monitorTestResult, v.null()),
});
