import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";

const HOUR_MS = 60 * 60 * 1000;
// Anybody can send an Origin header with a public key, so the list is capped.
const MAX_HOSTS_PER_ORGANIZATION = 50;
const MAX_HOST_LENGTH = 255;
const MAX_SDK_VERSION_LENGTH = 40;

interface HostRequest {
  host: string;
  organizationId: Id<"organizations">;
}

type InstallHost = Doc<"feedbackInstallHosts">;

const findHost = (ctx: MutationCtx, { host, organizationId }: HostRequest) =>
  ctx.db
    .query("feedbackInstallHosts")
    .withIndex("by_organization_host", (q) =>
      q.eq("organizationId", organizationId).eq("host", host)
    )
    .first();

const listHosts = (ctx: MutationCtx, organizationId: Id<"organizations">) =>
  ctx.db
    .query("feedbackInstallHosts")
    .withIndex("by_organization_host", (q) =>
      q.eq("organizationId", organizationId)
    )
    .take(MAX_HOSTS_PER_ORGANIZATION);

const lastActivity = (row: InstallHost): number =>
  Math.max(row.lastSeenAt ?? 0, row.lastRefusedAt ?? 0);

/** A public key was used from this site. Writes at most once per site and hour. */
export const recordSeenHost = async (
  ctx: MutationCtx,
  request: HostRequest & { sdkVersion?: string }
): Promise<void> => {
  const { host, organizationId } = request;
  if (host.length > MAX_HOST_LENGTH) {
    return;
  }
  const now = Date.now();
  const sdkVersion = request.sdkVersion?.slice(0, MAX_SDK_VERSION_LENGTH);
  const known = await findHost(ctx, request);
  if (known) {
    const isFresh = now - (known.lastSeenAt ?? 0) < HOUR_MS;
    if (!isFresh) {
      await ctx.db.patch(known._id, {
        lastSeenAt: now,
        sdkVersion: sdkVersion ?? known.sdkVersion,
      });
    }
    return;
  }
  const rows = await listHosts(ctx, organizationId);
  if (rows.length >= MAX_HOSTS_PER_ORGANIZATION) {
    const [oldest] = rows.sort((a, b) => lastActivity(a) - lastActivity(b));
    if (oldest) {
      await ctx.db.delete(oldest._id);
    }
  }
  await ctx.db.insert("feedbackInstallHosts", {
    host,
    lastSeenAt: now,
    organizationId,
    sdkVersion,
  });
};

/** A site outside the key's allowed domains tried it. A full list keeps what it has. */
export const recordRefusedHost = async (
  ctx: MutationCtx,
  request: HostRequest
): Promise<void> => {
  const { host, organizationId } = request;
  if (host.length > MAX_HOST_LENGTH) {
    return;
  }
  const now = Date.now();
  const known = await findHost(ctx, request);
  if (known) {
    if (now - (known.lastRefusedAt ?? 0) >= HOUR_MS) {
      await ctx.db.patch(known._id, { lastRefusedAt: now });
    }
    return;
  }
  const rows = await listHosts(ctx, organizationId);
  if (rows.length < MAX_HOSTS_PER_ORGANIZATION) {
    await ctx.db.insert("feedbackInstallHosts", {
      host,
      lastRefusedAt: now,
      organizationId,
    });
  }
};
