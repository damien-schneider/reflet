import type { Id } from "../_generated/dataModel";
import type { ActionCtx, MutationCtx } from "../_generated/server";
import { hmacSha256Hex } from "./hmac";
import { networkOf } from "./outbound/ip_ranges";
import { rateLimiter } from "./rate_limits";

type LimitName = keyof NonNullable<typeof rateLimiter.limits>;

interface VisitorLimits {
  organizationId: Id<"organizations">;
  perOrg: Extract<LimitName, `${string}PerOrg`>;
  /** Only somebody who proved who they are. Everybody else is their network. */
  personId: string | undefined;
  perVisitor: Extract<LimitName, `${string}PerVisitor`>;
}

/** A code for where the caller sits. The address itself is never stored. */
const networkCodeOfCaller = async (
  ctx: MutationCtx | ActionCtx
): Promise<string | null> => {
  const { ip } = await ctx.meta.getRequestMetadata();
  const secret = process.env.BETTER_AUTH_SECRET || "local";
  return ip === null ? null : await hmacSha256Hex(secret, networkOf(ip));
};

/**
 * Who sends too much to a workspace: this visitor, or everybody together. The
 * visitor is asked first, so that one person can’t use up what is for all.
 */
export async function whoIsOverLimit(
  ctx: MutationCtx | ActionCtx,
  limits: VisitorLimits
): Promise<"everybody" | "visitor" | null> {
  const { organizationId } = limits;
  const visitor = limits.personId ?? (await networkCodeOfCaller(ctx));
  if (visitor !== null) {
    const { ok } = await rateLimiter.limit(ctx, limits.perVisitor, {
      key: `${organizationId}:${visitor}`,
    });
    if (!ok) {
      return "visitor";
    }
  }
  const { ok } = await rateLimiter.limit(ctx, limits.perOrg, {
    key: organizationId,
  });
  return ok ? null : "everybody";
}
