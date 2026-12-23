import { Text } from "@ctrl-ui/react/ui/typography";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import Link from "next/link";
import { RelativeAge } from "@/components/list/relative-age";
import type { CustomerConversation } from "@/features/support/hooks/use-customer-conversations";
import {
  conversationTitle,
  customerStatus,
} from "@/features/support/lib/customer-words";

const COVERS_ROW =
  "min-w-0 text-start outline-none after:absolute after:inset-0 after:rounded-lg";

type ConversationTarget =
  | { hrefOf: (id: Id<"supportConversations">) => string }
  | { onOpen: (id: Id<"supportConversations">) => void };

function RowText({
  conversation,
  isUnread,
  target,
}: {
  conversation: CustomerConversation;
  isUnread: boolean;
  target: ConversationTarget;
}) {
  const { _id, lastMessagePreview, subject } = conversation;
  const title = (
    <Text
      as="span"
      className="line-clamp-1 break-all"
      size="body-lg"
      weight={isUnread ? "semibold" : "medium"}
    >
      {conversationTitle(conversation)}
    </Text>
  );
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
      {"hrefOf" in target ? (
        <Link className={COVERS_ROW} href={target.hrefOf(_id)}>
          {title}
        </Link>
      ) : (
        <button
          className={`${COVERS_ROW} cursor-pointer`}
          onClick={() => target.onOpen(_id)}
          type="button"
        >
          {title}
        </button>
      )}
      {subject && lastMessagePreview ? (
        <Text as="p" className="truncate" size="label" tone="muted">
          {lastMessagePreview}
        </Text>
      ) : null}
    </div>
  );
}

interface ConversationRowsProps {
  conversations: readonly CustomerConversation[];
  target: ConversationTarget;
  teamName: string;
}

/** What somebody asked, newest first. A reply they have not read stands out. */
export function ConversationRows({
  conversations,
  target,
  teamName,
}: ConversationRowsProps) {
  return (
    <ul aria-label="Your conversations" className="flex flex-col">
      {conversations.map((conversation) => {
        const { _id, lastMessageAt, status, userUnreadCount } = conversation;
        const isUnread = userUnreadCount > 0;
        return (
          <li
            className="has-[a:focus-visible,button:focus-visible]:outline-ring relative flex items-center gap-3 rounded-lg py-3.5 has-[a:focus-visible,button:focus-visible]:outline-2"
            key={_id}
          >
            <div className="flex min-w-0 flex-1 flex-col gap-1 sm:flex-row sm:items-center sm:gap-6">
              <RowText
                conversation={conversation}
                isUnread={isUnread}
                target={target}
              />
              <Text
                as="span"
                className="flex shrink-0 items-center gap-2"
                size="label"
                tone={isUnread ? "success" : "muted"}
                weight={isUnread ? "semibold" : "normal"}
              >
                {isUnread ? (
                  <span
                    aria-hidden="true"
                    className="bg-olive size-2 rounded-full"
                  />
                ) : null}
                {isUnread ? "New reply" : customerStatus(status, teamName)}
              </Text>
            </div>
            <RelativeAge at={lastMessageAt} className="w-8 text-end" />
          </li>
        );
      })}
    </ul>
  );
}
