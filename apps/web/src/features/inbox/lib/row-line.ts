import type { InboxRow } from "@/features/inbox/lib/inbox-types";
import type { DeliveryProblem } from "@/features/inbox/lib/thread/delivery-note";
import { deliveryProblem } from "@/features/inbox/lib/thread/delivery-note";

const NAME_BREAK = /\s+/;

const PROBLEM_LINES: Record<DeliveryProblem, (owner: string) => string> = {
  bounced: (owner) => `${owner} reply bounced. Check the address.`,
  complained: (owner) => `${owner} reply was marked as spam.`,
  failed: (owner) => `${owner} reply could not be emailed.`,
  suppressed: (owner) => `${owner} reply was not emailed. Check the address.`,
};

export interface RowLine {
  /** Who spoke last, when it was not the customer: "You", "Ada", "Draft". */
  prefix?: string;
  text: string;
  tone: "danger" | "muted" | "prose";
}

type RowLineSource = Pick<
  InboxRow,
  "adminUnreadCount" | "lastMessage" | "lastMessagePreview"
>;

const teammate = (lastMessage: InboxRow["lastMessage"]): string | undefined => {
  if (lastMessage?.senderType !== "admin") {
    return undefined;
  }
  return lastMessage.isViewer
    ? "You"
    : (lastMessage.senderName?.split(NAME_BREAK)[0] ?? "Team");
};

/** One line that says who spoke last and what is wrong, if anything is. */
export const rowLine = (
  { adminUnreadCount, lastMessage, lastMessagePreview }: RowLineSource,
  draft: string
): RowLine => {
  const sender = teammate(lastMessage);
  const problem = deliveryProblem(lastMessage?.delivery);
  if (problem && !lastMessage?.isRead) {
    const owner = lastMessage?.isViewer ? "Your" : `${sender ?? "The"}'s`;
    return { text: PROBLEM_LINES[problem](owner), tone: "danger" };
  }
  if (draft.trim()) {
    return { prefix: "Draft", text: draft.trim(), tone: "muted" };
  }
  return {
    prefix: sender,
    text: lastMessagePreview || "Sent a file",
    tone: adminUnreadCount > 0 ? "prose" : "muted",
  };
};
