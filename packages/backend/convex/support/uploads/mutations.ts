import { ConvexError, v } from "convex/values";
import type { Id } from "../../_generated/dataModel";
import type { MutationCtx } from "../../_generated/server";
import { mutation } from "../../_generated/server";
import { authComponent } from "../../auth/auth";
import { isOrgAdminViewer } from "../../shared/access";
import { goneError } from "../../shared/gone";
import { rateLimiter } from "../../shared/rate_limits";
import type { SupportCredential } from "../access";
import { requireConversationAccess, supportCredential } from "../access";
import { GUEST_ID_PATTERN } from "../conversation_writes";

interface UploadRequest {
  conversationId?: Id<"supportConversations">;
  credential?: SupportCredential;
  organizationId: Id<"organizations">;
}

/** Who may upload before the conversation exists: the same people who may open one. */
const newConversationSender = async (
  ctx: MutationCtx,
  { credential, organizationId }: UploadRequest
): Promise<string> => {
  const organization = await ctx.db.get(organizationId);
  if (!organization?.supportEnabled) {
    throw new ConvexError("This team doesn’t answer messages here right now.");
  }
  const user = await authComponent.safeGetAuthUser(ctx);
  if (user) {
    return user._id;
  }
  if (
    credential?.kind === "guest" &&
    GUEST_ID_PATTERN.test(credential.guestId)
  ) {
    return `guest:${credential.guestId}`;
  }
  throw new ConvexError("You can’t attach files here.");
};

const uploadSender = async (
  ctx: MutationCtx,
  request: UploadRequest
): Promise<string> => {
  if (!request.conversationId) {
    return await newConversationSender(ctx, request);
  }
  const conversation = await ctx.db.get(request.conversationId);
  if (conversation?.organizationId !== request.organizationId) {
    throw goneError("conversation");
  }
  const { viewerId } = await requireConversationAccess(
    ctx,
    conversation,
    request.credential
  );
  return viewerId;
};

export const limitCustomerUploads = async (
  ctx: MutationCtx,
  sender: { key: string; organizationId: Id<"organizations"> }
): Promise<void> => {
  await rateLimiter.limit(ctx, "supportUploadPerSender", {
    key: sender.key,
    throws: true,
  });
  await rateLimiter.limit(ctx, "supportUploadPerOrg", {
    key: sender.organizationId,
    throws: true,
  });
};

/**
 * POST the file to the returned URL with its own Content-Type, then pass the
 * storageId from the response with the message.
 */
export const generateUploadUrl = mutation({
  args: {
    conversationId: v.optional(v.id("supportConversations")),
    credential: v.optional(supportCredential),
    organizationId: v.id("organizations"),
  },
  handler: async (ctx, args) => {
    const senderId = await uploadSender(ctx, args);
    if (await isOrgAdminViewer(ctx, args.organizationId)) {
      await rateLimiter.limit(ctx, "storageUploadPerUser", {
        key: senderId,
        throws: true,
      });
    } else {
      await limitCustomerUploads(ctx, {
        key: senderId,
        organizationId: args.organizationId,
      });
    }
    return await ctx.storage.generateUploadUrl();
  },
  returns: v.string(),
});
