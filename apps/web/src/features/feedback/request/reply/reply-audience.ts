import type { ComposerAudience } from "@/components/message/composer/composer-foot";
import type { RequestReach } from "@/features/feedback/request/answer/reach/use-reach";
import { firstNameOf } from "@/features/feedback/workspace/request-person";
import type { RequestDetail } from "@/features/feedback/workspace/types";

const whoIsTold = ({ author }: RequestReach, name: string | null): string => {
  const who = name ?? "Whoever asked";
  switch (author.whyNoStageNotification) {
    case null:
      return `${who} gets a notification.`;
    case "no_account":
      return `${who} has no account here, so they won’t be notified.`;
    case "cannot_open":
      return `${who} can’t open this request, so they won’t be notified.`;
    default:
      return "People who follow it get a notification.";
  }
};

/** What happens to a reply, under the field somebody writes it in. */
export const replyAudience = (
  request: Pick<RequestDetail, "author" | "publication">,
  reach: RequestReach | null | undefined
): ComposerAudience | undefined => {
  if (request.publication !== "approved") {
    return {
      channel: "team",
      text:
        request.publication === "pending"
          ? "Goes public once this request is approved."
          : "Goes public if this request is shown to everyone.",
    };
  }
  if (!reach) {
    return undefined;
  }
  return {
    channel: "public",
    text: whoIsTold(reach, firstNameOf(request.author)),
  };
};
