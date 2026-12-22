import { v } from "convex/values";
import { query } from "../../_generated/server";
import { isOrgMemberViewer } from "../../shared/access";
import { isOrgAdminViewer } from "../access";
import {
  findSupportProfile,
  loadPublicSupportProfile,
  MAX_SHOWN_MEMBERS,
  publicSupportProfile,
} from "./public_profile";
import { MIN_ANSWERED_CONVERSATIONS, medianFirstReplyMs } from "./reply_time";

export const get = query({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    const organization = await ctx.db.get(args.organizationId);
    if (!organization?.supportEnabled) {
      return null;
    }
    const canView =
      organization.isPublic || (await isOrgMemberViewer(ctx, organization._id));
    return canView
      ? await loadPublicSupportProfile(ctx, organization._id)
      : null;
  },
  returns: v.union(publicSupportProfile, v.null()),
});

/** What the settings page edits, plus the reply time as visitors would see it. */
export const getSettings = query({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    const { organizationId } = args;
    if (!(await isOrgAdminViewer(ctx, organizationId))) {
      return null;
    }
    const profile = await findSupportProfile(ctx, organizationId);
    return {
      hoursText: profile?.hoursText,
      maximumShownMembers: MAX_SHOWN_MEMBERS,
      medianFirstReplyMs:
        (await medianFirstReplyMs(ctx, organizationId)) ?? undefined,
      minimumAnsweredConversations: MIN_ANSWERED_CONVERSATIONS,
      shownMemberIds: profile?.shownMemberIds ?? [],
    };
  },
  returns: v.union(
    v.object({
      hoursText: v.optional(v.string()),
      maximumShownMembers: v.number(),
      medianFirstReplyMs: v.optional(v.number()),
      minimumAnsweredConversations: v.number(),
      shownMemberIds: v.array(v.string()),
    }),
    v.null()
  ),
});
