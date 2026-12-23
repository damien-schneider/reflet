import type { ComposerAudience } from "@/components/message/composer/composer-foot";
import type { RequestReach } from "@/features/feedback/request/answer/reach/use-reach";
import { firstNameOf } from "@/features/feedback/workspace/request-person";
import type {
  RequestDetail,
  RequestWorkspace,
} from "@/features/feedback/workspace/types";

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

const whenItGoesPublic = (
  { publication }: Pick<RequestDetail, "publication">,
  isPublic: boolean
): string => {
  if (!isPublic) {
    return "Only your team sees this request.";
  }
  return publication === "pending"
    ? "Goes public once this request is approved."
    : "Goes public if this request is shown to everyone.";
};

interface ReplyReaders extends Pick<RequestWorkspace, "isPublic"> {
  /** Not known yet while it is undefined. */
  reach: RequestReach | null | undefined;
}

/** What happens to a reply, under the field somebody writes it in. */
export const replyAudience = (
  request: Pick<RequestDetail, "author" | "publication">,
  { isPublic, reach }: ReplyReaders
): ComposerAudience | undefined => {
  if (request.publication !== "approved") {
    return { channel: "team", text: whenItGoesPublic(request, isPublic) };
  }
  if (!reach) {
    return undefined;
  }
  return {
    channel: isPublic ? "public" : "team",
    text: whoIsTold(reach, firstNameOf(request.author)),
  };
};
