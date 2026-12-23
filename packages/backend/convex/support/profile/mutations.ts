import { ConvexError, v } from "convex/values";
import type { Id } from "../../_generated/dataModel";
import type { MutationCtx } from "../../_generated/server";
import { mutation } from "../../_generated/server";
import { requireOrgAdmin } from "../../shared/access";
import { getOrgMembership } from "../../shared/membership";
import { validateInputLength } from "../../shared/validators";
import { findSupportProfile, MAX_SHOWN_MEMBERS } from "./public_profile";

const MAX_HOURS_TEXT_LENGTH = 120;

const requireShownMembers = async (
  ctx: MutationCtx,
  organizationId: Id<"organizations">,
  memberIds: string[]
): Promise<string[]> => {
  const uniqueIds = [...new Set(memberIds)];
  if (uniqueIds.length > MAX_SHOWN_MEMBERS) {
    throw new ConvexError(`Show up to ${MAX_SHOWN_MEMBERS} people.`);
  }
  for (const userId of uniqueIds) {
    if (!(await getOrgMembership(ctx, organizationId, userId))) {
      throw new ConvexError("Only members of this workspace can be shown.");
    }
  }
  return uniqueIds;
};

/** Leave a field out to keep it; send an empty text to remove the hours. */
export const update = mutation({
  args: {
    hoursText: v.optional(v.string()),
    organizationId: v.id("organizations"),
    shownMemberIds: v.optional(v.array(v.string())),
  },
  handler: async (ctx, args) => {
    const { organizationId } = args;
    await requireOrgAdmin(ctx, organizationId, "edit the support profile");
    validateInputLength(args.hoursText, MAX_HOURS_TEXT_LENGTH, "Hours");

    const current = await findSupportProfile(ctx, organizationId);
    const fields = {
      hoursText:
        args.hoursText === undefined
          ? current?.hoursText
          : args.hoursText.trim() || undefined,
      shownMemberIds: args.shownMemberIds
        ? await requireShownMembers(ctx, organizationId, args.shownMemberIds)
        : (current?.shownMemberIds ?? []),
      updatedAt: Date.now(),
    };
    if (current) {
      await ctx.db.patch(current._id, fields);
    } else {
      await ctx.db.insert("supportProfiles", { ...fields, organizationId });
    }
    return null;
  },
  returns: v.null(),
});
