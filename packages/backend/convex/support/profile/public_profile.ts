import type { Infer } from "convex/values";
import { v } from "convex/values";
import type { Doc, Id } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import { authComponent } from "../../auth/auth";
import { publicName } from "../../people/public_name";
import { getOrgMembership } from "../../shared/membership";
import { medianFirstReplyMs } from "./reply_time";

export const MAX_SHOWN_MEMBERS = 3;

/** Absent parts are not known or not chosen, so the page leaves them out. */
export const publicSupportProfile = v.object({
  hoursText: v.optional(v.string()),
  medianFirstReplyMs: v.optional(v.number()),
  members: v.array(
    v.object({ image: v.optional(v.string()), name: v.string() })
  ),
});

type PublicSupportProfile = Infer<typeof publicSupportProfile>;

export const findSupportProfile = (
  ctx: QueryCtx,
  organizationId: Id<"organizations">
): Promise<Doc<"supportProfiles"> | null> =>
  ctx.db
    .query("supportProfiles")
    .withIndex("by_organization", (q) => q.eq("organizationId", organizationId))
    .unique();

const publicMember = async (
  ctx: QueryCtx,
  organizationId: Id<"organizations">,
  userId: string
): Promise<PublicSupportProfile["members"][number] | null> => {
  if (!(await getOrgMembership(ctx, organizationId, userId))) {
    return null;
  }
  const user = await authComponent.getAnyUserById(ctx, userId);
  // Without a name only the email would be left to show, and that stays private.
  const name = publicName(user?.name);
  return name ? { image: user?.image || undefined, name } : null;
};

export const loadPublicSupportProfile = async (
  ctx: QueryCtx,
  organizationId: Id<"organizations">
): Promise<PublicSupportProfile> => {
  const profile = await findSupportProfile(ctx, organizationId);
  const members = await Promise.all(
    (profile?.shownMemberIds ?? [])
      .slice(0, MAX_SHOWN_MEMBERS)
      .map((userId) => publicMember(ctx, organizationId, userId))
  );
  return {
    hoursText: profile?.hoursText,
    medianFirstReplyMs:
      (await medianFirstReplyMs(ctx, organizationId)) ?? undefined,
    members: members.filter((member) => member !== null),
  };
};
