"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@ctrl-ui/react/ui/tooltip";
import type { ReactNode } from "react";
import { ProductIcon } from "@/components/brand/product-icon";
import { AttachmentList } from "@/components/message/attachment-list";
import { Message } from "@/components/message/message";
import { MessageDelivery } from "@/components/message/message-delivery";
import { MessageTime } from "@/components/message/message-time";
import { OriginalEmailButton } from "@/features/inbox/components/conversation/thread/original-email";
import { SenderWarning } from "@/features/inbox/components/conversation/thread/sender-warning";
import type {
  InboxConversation,
  InboxMessage,
} from "@/features/inbox/lib/inbox-types";
import {
  conversationPerson,
  shortName,
} from "@/features/inbox/lib/person/conversation-person";
import {
  deliveryProblem,
  replyReceipt,
  wasEmailed,
} from "@/features/inbox/lib/thread/delivery-note";
import { MessageContent } from "@/features/support/components/thread/message/message-content";
import type { Reaction } from "@/features/support/components/thread/message/reactions";
import {
  QuickReaction,
  ReactionList,
} from "@/features/support/components/thread/message/reactions";
import type { Person } from "@/lib/person";

export interface ThreadMessageProps {
  /** Opens from the customer's name. */
  card: ReactNode;
  className?: string;
  conversation: InboxConversation;
  isLastReply: boolean;
  message: InboxMessage;
  /** Only for guests: an account keeps its own address. */
  onFixAddress?: () => void;
  /** Left out once the conversation has its request. */
  onMakeRequest?: (message: InboxMessage) => void;
  onReact: (emoji: string) => void;
  /** News only: the page they were on, when it changed. */
  page: string | null;
  reactions: readonly Reaction[];
  /** What customers see on a reply: "Acme support" and the logo. */
  teamIdentity: Person;
}

function MessageMeta({
  message: { createdAt, email },
  page,
}: Pick<ThreadMessageProps, "message" | "page">) {
  return (
    <>
      <MessageTime format="clock" sentAt={createdAt} />
      {wasEmailed(email) ? ", by email" : null}
      {page ? `, on ${page}` : null}
    </>
  );
}

function CornerActions({
  message,
  onMakeRequest,
  onReact,
  reactions,
}: Pick<
  ThreadMessageProps,
  "message" | "onMakeRequest" | "onReact" | "reactions"
>) {
  const canMakeRequest =
    onMakeRequest && message.senderType === "user" && message.body !== "";
  return (
    <>
      {reactions.length === 0 ? <QuickReaction onReact={onReact} /> : null}
      {canMakeRequest ? (
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                aria-label="Make a request from this message"
                iconOnly
                onClick={() => onMakeRequest(message)}
                size="sm"
                variant="ghost"
              />
            }
          >
            <ProductIcon name="feedback" />
          </TooltipTrigger>
          <TooltipContent>Make a request from this message</TooltipContent>
        </Tooltip>
      ) : null}
      {message.email?.direction === "inbound" ? (
        <OriginalEmailButton messageId={message._id} />
      ) : null}
    </>
  );
}

const deliveryOf = ({ email }: InboxMessage) =>
  email?.direction === "inbound" ? undefined : email;

function ReplyDelivery({
  conversation,
  isLastReply,
  message,
  onFixAddress,
}: Pick<
  ThreadMessageProps,
  "conversation" | "isLastReply" | "message" | "onFixAddress"
>) {
  const problem = deliveryProblem(deliveryOf(message));
  if (!(isLastReply || problem)) {
    return null;
  }
  const canFix = problem === "bounced" || problem === "suppressed";
  return (
    <div className="flex flex-wrap items-center gap-x-3">
      <MessageDelivery {...replyReceipt(message, shortName(conversation))} />
      {canFix && isLastReply && onFixAddress ? (
        <Button onClick={onFixAddress} size="xs" variant="link">
          Change the address
        </Button>
      ) : null}
    </div>
  );
}

/** One message, from the customer or from the team, and how it travelled. */
export function ThreadMessage({
  card,
  className,
  conversation,
  isLastReply,
  message,
  onFixAddress,
  onMakeRequest,
  onReact,
  page,
  reactions,
  teamIdentity,
}: ThreadMessageProps) {
  const isTeam = message.senderType === "admin";
  const hasExtras = message.attachments.length > 0 || reactions.length > 0;
  return (
    <Message
      actions={
        <CornerActions
          message={message}
          onMakeRequest={onMakeRequest}
          onReact={onReact}
          reactions={reactions}
        />
      }
      affiliation={
        isTeam ? message.sender?.name || message.sender?.email : undefined
      }
      attached={
        hasExtras ? (
          <div className="flex flex-col gap-2">
            <AttachmentList attachments={message.attachments} />
            <ReactionList onToggle={onReact} reactions={reactions} />
          </div>
        ) : undefined
      }
      author={isTeam ? teamIdentity : conversationPerson(conversation)}
      card={isTeam ? undefined : card}
      className={className}
      delivery={
        isTeam ? (
          <ReplyDelivery
            conversation={conversation}
            isLastReply={isLastReply}
            message={message}
            onFixAddress={onFixAddress}
          />
        ) : (
          <SenderWarning email={message.email} />
        )
      }
      time={<MessageMeta message={message} page={page} />}
      tone={isTeam ? "team" : "customer"}
    >
      <MessageContent message={message} />
    </Message>
  );
}
