import type { SupportEmailChannel } from "@reflet/backend/convex/support/validators";
import type { ComposerAudience } from "@/components/message/composer/composer-foot";
import type { InboxMessage, InboxRow } from "@/features/inbox/lib/inbox-types";

export type ReplyDelivery = NonNullable<
  NonNullable<InboxRow["lastMessage"]>["delivery"]
>;
type SkipReason = Extract<ReplyDelivery, { direction: "skipped" }>["reason"];

/** The server sends one link by email in this time, then waits. */
const NOTICE_WINDOW_MS = 30 * 60 * 1000;

const CHAT_ONLY = {
  no_email: "No email. Seen only if they reopen the chat.",
  paused: "Email sending is paused. Seen only in the chat.",
  suppressed:
    "Email to this address bounced or was unsubscribed. Seen only in the chat.",
  unverified_contact: "Email not confirmed yet. Seen only in the chat.",
} as const satisfies Record<
  Extract<SupportEmailChannel, { kind: "none" }>["reason"],
  string
>;

interface DeliveryNoteOptions {
  channel: SupportEmailChannel | undefined;
  /** When the last email with a link went out. */
  lastNoticeAt?: number;
  /** "Sofia". */
  name: string;
  now: number;
}

/** Under the composer: where the reply will be seen, before it is sent. */
export const deliveryNote = ({
  channel,
  lastNoticeAt,
  name,
  now,
}: DeliveryNoteOptions): ComposerAudience | undefined => {
  if (!channel) {
    return undefined;
  }
  if (channel.kind === "none") {
    return { channel: "chat", text: CHAT_ONLY[channel.reason] };
  }
  if (channel.kind === "full") {
    return {
      channel: "email",
      text: `Emailed to ${name} from ${channel.from}`,
    };
  }
  return lastNoticeAt !== undefined && lastNoticeAt > now - NOTICE_WINDOW_MS
    ? {
        channel: "chat",
        text: "Seen in the chat. An email with the link just went out.",
      }
    : {
        channel: "email",
        text: `${name} gets an email with a link to this chat`,
      };
};

const NOT_EMAILED: Record<SkipReason, string> = {
  no_email: "there is no address",
  paused: "sending is paused",
  rate_limited: "too many emails were sent",
  suppressed: "the address bounced or was unsubscribed",
  unverified_contact: "the address isn't confirmed",
};

export type DeliveryProblem =
  "bounced" | "complained" | "failed" | "suppressed";

/** What a teammate has to act on. "No email" is a fact, not a problem. */
export const deliveryProblem = (
  delivery: ReplyDelivery | undefined
): DeliveryProblem | null => {
  if (delivery?.direction === "skipped") {
    return delivery.reason === "suppressed" ? "suppressed" : null;
  }
  const status = delivery?.deliveryStatus;
  return status === "bounced" || status === "failed" || status === "complained"
    ? status
    : null;
};

const PROBLEM_TEXT: Record<DeliveryProblem, string> = {
  bounced: "This email bounced. Check the address.",
  complained: "They marked this email as spam. Email to them has stopped.",
  failed: "This email could not be sent.",
  suppressed:
    "Not emailed: the address bounced or was unsubscribed. Check the address.",
};

export interface ReplyReceipt {
  detail: string;
  state: "failed" | "seen" | "sent";
}

type OutboundDelivery = Extract<ReplyDelivery, { direction: "outbound" }>;

const emailedText = (delivery: OutboundDelivery, name: string): string => {
  if (delivery.mode === "notice") {
    return `${name} got an email with a link to this chat`;
  }
  if (delivery.deliveryStatus === "delivery_delayed") {
    return `The email to ${name} is delayed. It is still on its way.`;
  }
  return delivery.deliveryStatus && delivery.deliveryStatus !== "sent"
    ? `Delivered to ${name} by email`
    : `Emailed to ${name}`;
};

/** Under a reply: seen, delivered, or what went wrong. */
export const replyReceipt = (
  { email, isRead }: Pick<InboxMessage, "email" | "isRead">,
  name: string
): ReplyReceipt => {
  const delivery = email?.direction === "inbound" ? undefined : email;
  const problem = deliveryProblem(delivery);
  if (isRead) {
    return { detail: "Seen", state: "seen" };
  }
  if (problem) {
    return { detail: PROBLEM_TEXT[problem], state: "failed" };
  }
  if (!delivery) {
    return { detail: "Sent to the chat", state: "sent" };
  }
  if (delivery.direction === "skipped") {
    return {
      detail: `Sent to the chat. Not emailed: ${NOT_EMAILED[delivery.reason]}.`,
      state: "sent",
    };
  }
  return { detail: emailedText(delivery, name), state: "sent" };
};

/** For the line above a message: ", by email". */
export const wasEmailed = (email: InboxMessage["email"]): boolean =>
  email?.direction === "inbound" ||
  (email?.direction === "outbound" && email.mode === "full");
