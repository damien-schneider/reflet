import { ConvexError, v } from "convex/values";
import { mutation } from "../_generated/server";
import { MAX_VISITOR_ID_LENGTH } from "../shared/constants";
import { validateInputLength } from "../shared/validators";
import { limitCustomerUploads } from "../support/uploads/mutations";
import { findActiveWidget, visitorArgs, visitorKey } from "./visitor_thread";

/**
 * POST the file to the returned URL with its own Content-Type, then pass the
 * storageId from the response to sendMessage.
 */
export const generateUploadUrl = mutation({
  args: visitorArgs,
  handler: async (ctx, args) => {
    validateInputLength(args.visitorId, MAX_VISITOR_ID_LENGTH, "Visitor ID");
    const widget = await findActiveWidget(ctx, args.widgetId);
    const organization = widget && (await ctx.db.get(widget.organizationId));
    if (!(args.visitorId && widget && organization?.supportEnabled)) {
      throw new ConvexError("Live chat is turned off for this organization.");
    }
    await limitCustomerUploads(ctx, {
      key: visitorKey(widget, args.visitorId),
      organizationId: organization._id,
    });
    return await ctx.storage.generateUploadUrl();
  },
  returns: v.string(),
});
