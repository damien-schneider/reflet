import type { Infer } from "convex/values";
import { v } from "convex/values";
import type { Doc } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import { emailSendStatus } from "../../email/tableFields";
import { outboundDeliveryMode, outboundSkipReason } from "./tableFields";

/** What became of the email for a team reply. */
export const supportReplyDelivery = v.union(
  v.object({
    deliveryStatus: v.optional(emailSendStatus),
    direction: v.literal("outbound"),
    mode: outboundDeliveryMode,
  }),
  v.object({ direction: v.literal("skipped"), reason: outboundSkipReason })
);

export type SupportReplyDelivery = Infer<typeof supportReplyDelivery>;

export const supportMessageEmail = v.union(
  v.object({
    autoSubmitted: v.boolean(),
    direction: v.literal("inbound"),
    from: v.string(),
    senderAuthenticated: v.boolean(),
    senderMismatch: v.boolean(),
  }),
  ...supportReplyDelivery.members
);

export type SupportMessageEmail = Infer<typeof supportMessageEmail>;

export const describeReplyDelivery = async (
  ctx: QueryCtx,
  message: Doc<"supportMessages">
): Promise<SupportReplyDelivery | undefined> => {
  const outbound = message.outboundEmail;
  if (!outbound) {
    return undefined;
  }
  if (outbound.status === "skipped") {
    return { direction: "skipped", reason: outbound.reason };
  }
  const sendLog = await ctx.db.get(outbound.sendLogId);
  return {
    deliveryStatus: sendLog?.status,
    direction: "outbound",
    mode: outbound.mode,
  };
};

export const describeMessageEmail = async (
  ctx: QueryCtx,
  message: Doc<"supportMessages">
): Promise<SupportMessageEmail | undefined> => {
  if (!message.inboundEmailId) {
    return await describeReplyDelivery(ctx, message);
  }
  const inbound = await ctx.db.get(message.inboundEmailId);
  return inbound
    ? {
        autoSubmitted: inbound.isAutoSubmitted ?? false,
        direction: "inbound",
        from: inbound.from,
        senderAuthenticated: inbound.senderAuthenticated ?? false,
        senderMismatch: inbound.senderMismatch ?? false,
      }
    : undefined;
};
