"use client";

import { Button, ButtonLink } from "@ctrl-ui/react/ui/button";
import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import { ArrowLeftIcon, LockSimpleIcon } from "@phosphor-icons/react";
import type { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import type { FunctionReturnType } from "convex/server";
import { useSetAtom } from "jotai";
import Link from "next/link";
import { ListSkeleton } from "@/components/list/list-skeleton";
import { RequestLinkRow } from "@/components/request/request-link-row";
import { EmptyState } from "@/components/state/empty-state";
import { useWayBack } from "@/features/portal/hooks/use-portal-pages";
import { IdeaVote } from "@/features/portal/ideas/vote/idea-vote";
import type {
  Portal,
  PortalRequest,
} from "@/features/portal/lib/portal-request";
import { PortalColumn } from "@/features/portal/shell/frame/portal-column";
import { usePortalViewer } from "@/features/portal/shell/nav/use-portal-viewer";
import { PortalMark } from "@/features/portal/shell/portal-mark";
import { SupportCard } from "@/features/portal/support/support-card";
import { SupportGate } from "@/features/portal/support/support-gate";
import type { SupportMessage } from "@/features/support/components/thread/message/message-content";
import { PageThread } from "@/features/support/components/thread/page-thread";
import { useCustomerConversations } from "@/features/support/hooks/use-customer-conversations";
import type { ThreadAddress } from "@/features/support/hooks/use-thread";
import { useThread } from "@/features/support/hooks/use-thread";
import { conversationTitle } from "@/features/support/lib/customer-words";
import { signInForAtom } from "@/store/portal";

type Conversation = NonNullable<
  FunctionReturnType<typeof api.support.conversations.get>
>;

function ConversationHead({ href, title }: { href: string; title: string }) {
  const goBack = useWayBack(href);
  return (
    <header className="flex items-center gap-3">
      <ButtonLink
        aria-label="All conversations"
        className="shrink-0 pointer-coarse:size-11"
        iconOnly
        render={<Link href={href} onClick={goBack} />}
        size="md"
        variant="surface"
      >
        <ArrowLeftIcon aria-hidden="true" />
      </ButtonLink>
      <Heading
        className="line-clamp-2 min-w-0 flex-1 break-words"
        level={1}
        size="heading-2"
      >
        {title}
      </Heading>
      <span className="text-muted-foreground flex shrink-0 items-center gap-1.5">
        <LockSimpleIcon aria-hidden="true" className="size-4" />
        <Text as="span" size="label" tone="muted">
          Private
        </Text>
      </span>
    </header>
  );
}

/** The idea the team tied to this conversation, to vote for on the spot. */
function LinkedIdea({
  idea,
  portal,
}: {
  idea: NonNullable<Conversation["linkedRequest"]>;
  portal: Portal;
}) {
  const { hasVoted, id, stage, status, title, voteCount } = idea;
  return (
    <section aria-label="Linked idea" className="ps-12 max-sm:ps-0">
      <RequestLinkRow
        href={portal.links.idea(id)}
        size="lg"
        stageName={stage?.name}
        status={status}
        title={title}
        vote={
          <IdeaVote
            idea={{
              _id: id,
              title,
              voteCount,
              voteType: hasVoted ? "upvote" : null,
            }}
          />
        }
        voteCount={voteCount}
      />
    </section>
  );
}

function ConversationMissing({ portal }: { portal: Portal }) {
  const viewer = usePortalViewer(portal);
  const signInFor = useSetAtom(signInForAtom);
  return (
    <EmptyState
      action={
        viewer.kind === "visitor" ? (
          <Button onClick={() => signInFor(null)} size="lg" variant="solid">
            Sign in
          </Button>
        ) : undefined
      }
      className="flex-1"
      description={
        viewer.kind === "visitor"
          ? "It opens in the browser it was started in, from the link in our emails, or with the account that wrote it."
          : "It was removed, or it belongs to another account."
      }
      headingLevel={1}
      title="Conversation unavailable"
    >
      <ButtonLink
        render={<Link href={portal.links.support} />}
        size="lg"
        variant="surface"
      >
        Go to support
      </ButtonLink>
    </EmptyState>
  );
}

function ReadyConversation({
  conversation,
  messages,
  portal,
  thread,
}: {
  conversation: Conversation;
  messages: readonly SupportMessage[] | undefined;
  portal: Portal;
  thread: ThreadAddress;
}) {
  const { links, org } = portal;
  return (
    <>
      <ConversationHead
        href={links.support}
        title={conversationTitle(conversation, messages?.at(0)?.body)}
      />
      <PageThread
        conversation={conversation}
        footnote={
          conversation.linkedRequest ? (
            <LinkedIdea idea={conversation.linkedRequest} portal={portal} />
          ) : null
        }
        messages={messages}
        team={{
          card: <SupportCard openId={thread.id} portal={portal} />,
          mark: <PortalMark org={org} size="message" />,
          name: `${org.name} support`,
        }}
        thread={thread}
      />
    </>
  );
}

function ConversationOf({
  id,
  portal,
}: {
  id: Id<"supportConversations">;
  portal: Portal;
}) {
  const { credential } = useCustomerConversations(portal.org);
  const thread = { credential, id };
  const { conversation, messages } = useThread(thread);
  const viewer = usePortalViewer(portal);
  const isElsewhere =
    conversation && conversation.organizationId !== portal.org._id;
  if (conversation === undefined || viewer.kind === "unknown") {
    return (
      <ListSkeleton label="Loading the conversation" rows={3} shape="message" />
    );
  }
  return conversation === null || isElsewhere ? (
    <ConversationMissing portal={portal} />
  ) : (
    <ReadyConversation
      conversation={conversation}
      messages={messages}
      portal={portal}
      thread={thread}
    />
  );
}

/** One conversation with a team, as wide as a letter. */
export function ConversationPage({
  id,
  request,
}: {
  /** Null when the address is no conversation at all. */
  id: Id<"supportConversations"> | null;
  request: PortalRequest;
}) {
  return (
    <SupportGate request={request}>
      {(portal) => (
        <PortalColumn className="pt-6">
          {id ? (
            <ConversationOf id={id} portal={portal} />
          ) : (
            <ConversationMissing portal={portal} />
          )}
        </PortalColumn>
      )}
    </SupportGate>
  );
}
