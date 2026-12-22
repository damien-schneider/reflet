"use node";

import { render } from "@react-email/render";
import type { Infer } from "convex/values";
import { internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import type { ActionCtx } from "../_generated/server";
import type { emailTypeValidator } from "./tableFields";

const FROM_ADDRESS =
  process.env.RESEND_FROM_EMAIL ?? "notifications@mail.reflet.app";
const UNSAFE_NAME_CHARACTERS = /[\r\n"<>]/g;
const MAX_NAME_LENGTH = 64;

/** A sender name chosen by a workspace must not break out of the From header. */
export const senderNamed = (name: string): string => {
  const safeName = name
    .replace(UNSAFE_NAME_CHARACTERS, "")
    .trim()
    .slice(0, MAX_NAME_LENGTH);
  return `"${safeName || "Reflet"}" <${FROM_ADDRESS}>`;
};

export const REFLET_SENDER = senderNamed("Reflet");
export const SUPPORT_EMAIL = "support@reflet.app";

/** RFC 8058: the mail client shows its own unsubscribe button and posts to `url`. */
export const oneClickUnsubscribe = (url: string) => [
  { name: "List-Unsubscribe", value: `<${url}>` },
  { name: "List-Unsubscribe-Post", value: "List-Unsubscribe=One-Click" },
];

interface OutgoingEmail {
  emailType?: Infer<typeof emailTypeValidator>;
  from: string;
  headers?: { name: string; value: string }[];
  organizationId?: Id<"organizations">;
  releaseId?: Id<"releases">;
  replyTo?: string;
  subject: string;
  to: string;
}

const isSuppressed = async (ctx: ActionCtx, email: string): Promise<boolean> =>
  await ctx.runQuery(internal.email.suppression.isEmailSuppressed, { email });

/** Renders an email both ways, for clients that show HTML and those that don't. */
export const deliverEmail = async (
  ctx: ActionCtx,
  component: Parameters<typeof render>[0],
  email: OutgoingEmail
): Promise<void> => {
  await ctx.runMutation(internal.email.send.sendEmail, {
    ...email,
    html: await render(component),
    text: await render(component, { plainText: true }),
  });
};

/** For emails nobody asked for twice: a bounced or reported address gets none. */
export const deliverUnlessSuppressed = async (
  ctx: ActionCtx,
  component: Parameters<typeof render>[0],
  email: OutgoingEmail
): Promise<boolean> => {
  if (await isSuppressed(ctx, email.to)) {
    return false;
  }
  await deliverEmail(ctx, component, email);
  return true;
};
