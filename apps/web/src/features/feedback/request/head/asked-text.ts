import {
  authorName,
  originText,
} from "@/features/feedback/workspace/request-person";
import type { RequestDetail } from "@/features/feedback/workspace/types";
import { pageLabel } from "@/features/inbox/lib/person/conversation-person";
import { dayLabel, momentLabel } from "@/lib/moment-label";
import { personName } from "@/lib/person";

export type AskedRequest = Pick<
  RequestDetail,
  "addedBy" | "askedFrom" | "author" | "createdAt"
> & { context?: { url?: string } };

/** "today, 9:41" in the middle of a sentence. */
export const momentInSentence = (
  at: number,
  now: number = Date.now()
): string => {
  const label = momentLabel(at, now);
  return label.startsWith("Today") || label.startsWith("Yesterday")
    ? label.charAt(0).toLowerCase() + label.slice(1)
    : label;
};

/** Who asked, when and where, in one sentence. */
export const askedText = (
  { addedBy, askedFrom, author, context, createdAt }: AskedRequest,
  now: number = Date.now()
): string => {
  const day = dayLabel(createdAt, now);
  if (addedBy) {
    return `Added ${day} by ${personName(addedBy)} for ${authorName(author)}.`;
  }
  const page = pageLabel(context?.url);
  if (askedFrom === "widget" && page) {
    const who = author.kind === "visitor" ? "" : ` by ${authorName(author)}`;
    return `Sent from the widget ${momentInSentence(createdAt, now)}${who}, on ${page}.`;
  }
  const place =
    askedFrom && askedFrom !== "team" ? `, ${originText(askedFrom)}` : "";
  return `First asked ${day} by ${authorName(author)}${place}.`;
};
