"use node";

import { InvitationEmail } from "@reflet/email/templates/invitation-email";
import { PasswordResetEmail } from "@reflet/email/templates/password-reset-email";
import { PlatformAlertEmail } from "@reflet/email/templates/platform-alert-email";
import { StatusIncidentEmail } from "@reflet/email/templates/status-incident-email";
import { StatusMaintenanceEmail } from "@reflet/email/templates/status-maintenance-email";
import { SubscriptionConfirmationEmail } from "@reflet/email/templates/subscription-confirmation-email";
import { VerificationEmail } from "@reflet/email/templates/verification-email";
import { WeeklyDigestEmail } from "@reflet/email/templates/weekly-digest-email";
import { v } from "convex/values";
import { internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import type { ActionCtx } from "../_generated/server";
import { internalAction } from "../_generated/server";
import {
  statusIncidentEmailFields,
  statusMaintenanceEmailFields,
} from "../status/incidentNotifications";
import { statusOneClickUrl } from "./customers/unsubscribe_routes";
import {
  deliverEmail,
  deliverUnlessSuppressed,
  oneClickUnsubscribe,
  REFLET_SENDER,
  SUPPORT_EMAIL,
  senderNamed,
} from "./deliver";

export const sendVerificationEmail = internalAction({
  args: {
    to: v.string(),
    userName: v.optional(v.string()),
    verificationUrl: v.string(),
  },
  handler: async (ctx, { to, ...content }) => {
    await deliverEmail(ctx, VerificationEmail(content), {
      from: REFLET_SENDER,
      replyTo: SUPPORT_EMAIL,
      subject: "Verify your email address",
      to,
    });
    return null;
  },
  returns: v.null(),
});

export const sendPasswordResetEmail = internalAction({
  args: {
    resetUrl: v.string(),
    to: v.string(),
    userName: v.optional(v.string()),
  },
  handler: async (ctx, { to, ...content }) => {
    await deliverEmail(ctx, PasswordResetEmail(content), {
      from: REFLET_SENDER,
      replyTo: SUPPORT_EMAIL,
      subject: "Reset your Reflet password",
      to,
    });
    return null;
  },
  returns: v.null(),
});

export const sendInvitationEmail = internalAction({
  args: {
    acceptUrl: v.string(),
    inviterName: v.string(),
    organizationName: v.string(),
    role: v.union(v.literal("admin"), v.literal("member")),
    to: v.string(),
  },
  handler: async (ctx, { to, ...content }) => {
    await deliverEmail(ctx, InvitationEmail(content), {
      from: REFLET_SENDER,
      replyTo: SUPPORT_EMAIL,
      subject: `Join ${content.organizationName} on Reflet`,
      to,
    });
    return null;
  },
  returns: v.null(),
});

export const sendWeeklyDigestEmail = internalAction({
  args: {
    dashboardUrl: v.string(),
    newFeedbackCount: v.number(),
    organizationName: v.string(),
    statusChanges: v.array(
      v.object({
        from: v.string(),
        title: v.string(),
        to: v.string(),
        url: v.string(),
      })
    ),
    to: v.string(),
    topFeedback: v.array(
      v.object({
        status: v.string(),
        title: v.string(),
        url: v.string(),
        voteCount: v.number(),
      })
    ),
    totalVotes: v.number(),
    unsubscribeUrl: v.string(),
  },
  handler: async (ctx, { to, ...content }) => {
    await deliverEmail(ctx, WeeklyDigestEmail(content), {
      from: REFLET_SENDER,
      replyTo: SUPPORT_EMAIL,
      subject: `${content.organizationName} - Weekly Digest`,
      to,
    });
    return null;
  },
  returns: v.null(),
});

export const sendPlatformAlertEmail = internalAction({
  args: {
    details: v.array(v.string()),
    subject: v.string(),
    title: v.string(),
  },
  handler: async (ctx, { subject, ...content }) => {
    await deliverEmail(ctx, PlatformAlertEmail(content), {
      from: REFLET_SENDER,
      subject: `[Reflet] ${subject}`,
      to: SUPPORT_EMAIL,
    });
    return null;
  },
  returns: v.null(),
});

/** What a template needs to look like the workspace its reader knows. */
const brandProps = async (
  ctx: ActionCtx,
  organizationId: Id<"organizations"> | undefined
): Promise<{ hideBranding?: boolean; organizationLogo?: string }> => {
  const brand = organizationId
    ? await ctx.runQuery(internal.email.customers.brand.get, { organizationId })
    : null;
  return { hideBranding: brand?.hideBranding, organizationLogo: brand?.logo };
};

export const sendSubscriptionConfirmationEmail = internalAction({
  args: {
    confirmUrl: v.string(),
    list: v.union(v.literal("changelog"), v.literal("status")),
    organizationId: v.optional(v.id("organizations")),
    organizationName: v.string(),
    to: v.string(),
  },
  handler: async (ctx, { organizationId, to, ...content }) => {
    const brand = await brandProps(ctx, organizationId);
    await deliverUnlessSuppressed(
      ctx,
      SubscriptionConfirmationEmail({ ...content, ...brand }),
      {
        from: senderNamed(content.organizationName),
        subject: `Confirm your subscription to ${content.organizationName}`,
        to,
      }
    );
    return null;
  },
  returns: v.null(),
});

export const sendStatusIncidentEmail = internalAction({
  args: {
    ...statusIncidentEmailFields,
    organizationId: v.optional(v.id("organizations")),
    to: v.string(),
    unsubscribeToken: v.string(),
    unsubscribeUrl: v.string(),
  },
  handler: async (
    ctx,
    { organizationId, to, unsubscribeToken, ...content }
  ) => {
    const brand = await brandProps(ctx, organizationId);
    await deliverUnlessSuppressed(
      ctx,
      StatusIncidentEmail({ ...content, ...brand }),
      {
        from: senderNamed(content.organizationName),
        headers: oneClickUnsubscribe(statusOneClickUrl(unsubscribeToken)),
        subject: `${content.organizationName} - ${content.title}`,
        to,
      }
    );
    return null;
  },
  returns: v.null(),
});

export const sendStatusMaintenanceEmail = internalAction({
  args: {
    ...statusMaintenanceEmailFields,
    organizationId: v.optional(v.id("organizations")),
    to: v.string(),
    unsubscribeToken: v.string(),
    unsubscribeUrl: v.string(),
  },
  handler: async (
    ctx,
    { organizationId, to, unsubscribeToken, ...content }
  ) => {
    const brand = await brandProps(ctx, organizationId);
    await deliverUnlessSuppressed(
      ctx,
      StatusMaintenanceEmail({ ...content, ...brand }),
      {
        from: senderNamed(content.organizationName),
        headers: oneClickUnsubscribe(statusOneClickUrl(unsubscribeToken)),
        subject: `${content.organizationName} - Scheduled maintenance: ${content.title}`,
        to,
      }
    );
    return null;
  },
  returns: v.null(),
});
