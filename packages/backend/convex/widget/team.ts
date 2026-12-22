import { v } from "convex/values";
import { query } from "../_generated/server";
import {
  loadPublicSupportProfile,
  publicSupportProfile,
} from "../support/profile/public_profile";
import { findActiveWidget } from "./visitor_thread";

/** Who answers, for the open chat panel. Kept out of getConfig, which every page view loads. */
export const get = query({
  args: { widgetId: v.string() },
  handler: async (ctx, args) => {
    const widget = await findActiveWidget(ctx, args.widgetId);
    const organization = widget && (await ctx.db.get(widget.organizationId));
    return organization?.supportEnabled
      ? await loadPublicSupportProfile(ctx, organization._id)
      : null;
  },
  returns: v.union(publicSupportProfile, v.null()),
});
