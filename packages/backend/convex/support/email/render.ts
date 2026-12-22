"use node";

import { render } from "@react-email/render";
import { SupportContactConfirmationEmail } from "@reflet/email/templates/support-contact-confirmation-email";
import { SupportForwardingTestEmail } from "@reflet/email/templates/support-forwarding-test-email";
import { SupportReplyEmail } from "@reflet/email/templates/support-reply-email";
import { SupportReplyNoticeEmail } from "@reflet/email/templates/support-reply-notice-email";
import { v } from "convex/values";
import { internal } from "../../_generated/api";
import { internalAction } from "../../_generated/server";
import { brandProps } from "../../email/customers/brand_props";
import { replyEmailBody } from "../thread/reply_email_body";
import { SUPPORT_INBOUND_DOMAIN, SUPPORT_NOTIFICATIONS_FROM } from "./client";
import type { ReplyToDeliver } from "./outbound";

const MAX_DISPLAY_NAME_LENGTH = 64;
const DISPLAY_NAME_UNSAFE_CHARS = /[\r\n"<>]/g;

export const AUTOMATED_HEADERS = [
  { name: "Auto-Submitted", value: "auto-generated" },
  { name: "X-Auto-Response-Suppress", value: "All" },
];

const renderBoth = async (email: Parameters<typeof render>[0]) => ({
  html: await render(email),
  text: await render(email, { plainText: true }),
});

const sanitizedDisplayName = (name: string): string =>
  name
    .replace(DISPLAY_NAME_UNSAFE_CHARS, "")
    .trim()
    .slice(0, MAX_DISPLAY_NAME_LENGTH);

const threadingHeaders = (
  rfcMessageId: string,
  referencedMessageIds: string[]
) => {
  const [inReplyTo] = referencedMessageIds.slice(-1);
  return [
    { name: "Message-ID", value: rfcMessageId },
    ...(inReplyTo
      ? [
          { name: "In-Reply-To", value: inReplyTo },
          { name: "References", value: referencedMessageIds.join(" ") },
        ]
      : []),
  ];
};

const unsubscribeHeaders = (token: string) => [
  {
    name: "List-Unsubscribe",
    value: `<${process.env.CONVEX_SITE_URL ?? ""}/resend-support-unsubscribe?t=${token}>`,
  },
  { name: "List-Unsubscribe-Post", value: "List-Unsubscribe=One-Click" },
];

interface ReplyThread {
  brand: Awaited<ReturnType<typeof brandProps>>;
  headers: { name: string; value: string }[];
  url: string;
}

/** From the team's own domain, with the reply in it. */
const replyEmail = async (
  reply: ReplyToDeliver,
  fromAddress: string,
  thread: ReplyThread
) => {
  const { authorName, organizationName } = reply;
  const senderName = authorName
    ? `${authorName} (${organizationName})`
    : organizationName;
  const subject = reply.subject ?? "Your request";
  return {
    ...(await renderBoth(
      SupportReplyEmail({
        ...thread.brand,
        authorName,
        body: replyEmailBody(reply),
        organizationName,
        threadUrl: thread.url,
      })
    )),
    emailType: "support_reply" as const,
    from: `"${sanitizedDisplayName(senderName)}" <${fromAddress}>`,
    headers: thread.headers,
    subject: reply.opensThread ? subject : `Re: ${subject}`,
  };
};

/** From Reflet, and only says that a reply is waiting. */
const replyNoticeEmail = async (reply: ReplyToDeliver, thread: ReplyThread) => {
  const { organizationName, token } = reply;
  return {
    ...(await renderBoth(
      SupportReplyNoticeEmail({
        ...thread.brand,
        organizationName,
        threadUrl: thread.url,
      })
    )),
    emailType: "support_reply_notice" as const,
    from: SUPPORT_NOTIFICATIONS_FROM,
    headers: [
      ...thread.headers,
      ...AUTOMATED_HEADERS,
      ...unsubscribeHeaders(token),
    ],
    subject: `New reply from ${organizationName}`,
  };
};

export const deliverAdminReply = internalAction({
  args: { messageId: v.id("supportMessages") },
  handler: async (ctx, { messageId }) => {
    const reply = await ctx.runQuery(
      internal.support.email.outbound.getDeliveryContext,
      { messageId }
    );
    if (!reply) {
      return null;
    }
    const { delivery, token } = reply;
    if (delivery.kind === "none") {
      await ctx.runMutation(
        internal.support.email.outbound.markOutboundSkipped,
        { messageId, reason: delivery.reason }
      );
      return null;
    }

    const rfcMessageId = `<m.${messageId}.${token}@${SUPPORT_INBOUND_DOMAIN}>`;
    const thread = {
      brand: await brandProps(ctx, reply.organizationId),
      headers: threadingHeaders(rfcMessageId, reply.referencedMessageIds),
      url: `${process.env.SITE_URL ?? ""}/support/t/${token}`,
    };
    const email =
      delivery.kind === "full"
        ? await replyEmail(reply, delivery.from, thread)
        : await replyNoticeEmail(reply, thread);
    await ctx.runMutation(internal.support.email.outbound.sendSupportEmail, {
      ...email,
      organizationId: reply.organizationId,
      reply: { messageId, rfcMessageId },
      replyTo: `r+${token}@${SUPPORT_INBOUND_DOMAIN}`,
      to: delivery.to,
    });
    return null;
  },
  returns: v.null(),
});

export const sendContactConfirmation = internalAction({
  args: {
    organizationId: v.id("organizations"),
    organizationName: v.string(),
    to: v.string(),
    token: v.string(),
  },
  handler: async (ctx, args) => {
    const confirmUrl = `${process.env.SITE_URL ?? ""}/support/confirm?token=${args.token}`;
    await ctx.runMutation(internal.support.email.outbound.sendSupportEmail, {
      ...(await renderBoth(
        SupportContactConfirmationEmail({
          ...(await brandProps(ctx, args.organizationId)),
          confirmUrl,
          organizationName: args.organizationName,
        })
      )),
      emailType: "support_contact_confirmation",
      from: SUPPORT_NOTIFICATIONS_FROM,
      headers: AUTOMATED_HEADERS,
      organizationId: args.organizationId,
      subject: `Confirm your email for ${args.organizationName}`,
      to: args.to,
    });
    return null;
  },
  returns: v.null(),
});

export const sendForwardingTest = internalAction({
  args: {
    code: v.string(),
    organizationId: v.id("organizations"),
    organizationName: v.string(),
    to: v.string(),
  },
  handler: async (ctx, args) => {
    await ctx.runMutation(internal.support.email.outbound.sendSupportEmail, {
      ...(await renderBoth(
        SupportForwardingTestEmail({ organizationName: args.organizationName })
      )),
      emailType: "support_forwarding_test",
      from: SUPPORT_NOTIFICATIONS_FROM,
      organizationId: args.organizationId,
      subject: `Reflet forwarding test [reflet-forwarding-test:${args.code}]`,
      to: args.to,
    });
    return null;
  },
  returns: v.null(),
});
