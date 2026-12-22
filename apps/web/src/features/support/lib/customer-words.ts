import type { SupportReplyEmail } from "@reflet/backend/convex/support/validators";
import type { ConversationStatus } from "@/features/support/lib/conversation-status";

interface TitledConversation {
  lastMessagePreview?: string;
  subject?: string;
}

const MAX_TITLE = 70;
const FINAL_STOP = /\.$/;
const FIRST_SENTENCE = /^.+?(?:[?!]|\.(?=\s|$))/;

const clipped = (text: string): string =>
  text.length > MAX_TITLE ? `${text.slice(0, MAX_TITLE - 1).trimEnd()}…` : text;

/**
 * What a message is about: its first question or sentence. Few people write a
 * subject when they are asked for one, so nobody is asked.
 */
export const topicOf = (message: string): string => {
  const line = message.split("\n").find((text) => text.trim() !== "") ?? "";
  const [sentence = line] = line.trim().match(FIRST_SENTENCE) ?? [line.trim()];
  return clipped(sentence.replace(FINAL_STOP, ""));
};

export const conversationTitle = (
  { lastMessagePreview, subject }: TitledConversation,
  firstMessage?: string
): string =>
  subject?.trim() ||
  topicOf(firstMessage ?? "") ||
  lastMessagePreview ||
  "Your message";

/** Whose turn it is, from the customer's side. */
export const customerStatus = (
  status: ConversationStatus,
  teamName: string
): string => {
  if (status === "open") {
    return `Waiting for ${teamName}`;
  }
  if (status === "awaiting_reply") {
    return "Answered";
  }
  return status === "resolved" ? "Resolved" : "Closed";
};

/** Where an answer turns up. Never an email that does not go out. */
export const replyPlace = (email: SupportReplyEmail | undefined): string => {
  if (email?.state === "on") {
    return `Replies appear here. We email ${email.address} when there is one.`;
  }
  return email?.state === "confirm"
    ? `Replies appear here. To hear about them by email too, open the one we sent to ${email.address} and confirm.`
    : "Replies appear here.";
};

interface ThreadMessage {
  sender?: { name?: string };
  senderType: "admin" | "user";
}

const FIRST_NAME = /^\S+/;

/** "Reply to Maya…" once Maya answered, "Reply to Acme support…" before. */
export const replyRecipient = (
  messages: readonly ThreadMessage[],
  teamName: string
): string => {
  const answer = messages.findLast(({ senderType }) => senderType === "admin");
  return answer?.sender?.name?.trim().match(FIRST_NAME)?.[0] ?? teamName;
};

const HOUR_MS = 3_600_000;
const HOURS_PER_DAY = 24;

/** "Usually replies within 2 hours", rounded up so nobody is let down. */
export const replyTimeWords = (medianMs: number): string => {
  const hours = Math.max(1, Math.ceil(medianMs / HOUR_MS));
  if (hours === 1) {
    return "Usually replies within an hour";
  }
  if (hours <= HOURS_PER_DAY) {
    return `Usually replies within ${hours} hours`;
  }
  return `Usually replies within ${Math.ceil(hours / HOURS_PER_DAY)} days`;
};
