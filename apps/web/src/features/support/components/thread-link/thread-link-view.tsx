"use client";

import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import { LinkBreakIcon } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { ListSkeleton } from "@/components/list/list-skeleton";
import { EmptyState } from "@/components/state/empty-state";
import { PortalColumn } from "@/features/portal/shell/frame/portal-column";
import { PortalMark } from "@/features/portal/shell/portal-mark";
import { PageThread } from "@/features/support/components/thread/page-thread";
import { LinkShell } from "@/features/support/components/thread-link/link-shell";
import { ThreadEmailToggle } from "@/features/support/components/thread-link/thread-email-toggle";
import { useLinkedOrg } from "@/features/support/hooks/use-linked-org";
import { useThread } from "@/features/support/hooks/use-thread";
import { conversationTitle } from "@/features/support/lib/customer-words";

type ThreadLink = NonNullable<
  FunctionReturnType<typeof api.support.thread_links.resolve>
>;

function LinkedThread({ link, token }: { link: ThreadLink; token: string }) {
  const thread = {
    credential: { kind: "thread", token },
    id: link.conversationId,
  } as const;
  const { conversation, messages } = useThread(thread);
  const org = useLinkedOrg(link.organization.slug);
  if (conversation === null) {
    return (
      <EmptyState
        className="flex-1"
        description="It was removed, or this link no longer opens it."
        headingLevel={1}
        title="Conversation unavailable"
      />
    );
  }
  if (conversation === undefined) {
    return (
      <ListSkeleton label="Loading the conversation" rows={3} shape="message" />
    );
  }
  return (
    <>
      <header className="flex flex-col gap-1.5">
        <Heading className="break-words" level={1} size="heading-2">
          {conversationTitle(conversation, messages?.at(0)?.body)}
        </Heading>
        <Text as="p" className="text-pretty" size="label" tone="muted">
          Anyone with this link can read and reply, so don’t share it.
        </Text>
      </header>
      <PageThread
        conversation={{
          ...conversation,
          // The switch below says the rest, once the address is confirmed.
          replyEmail:
            conversation.replyEmail?.state === "confirm"
              ? conversation.replyEmail
              : undefined,
        }}
        footnote={<ThreadEmailToggle token={token} />}
        messages={messages}
        team={{
          mark: <PortalMark org={org ?? link.organization} size="message" />,
          name: `${link.organization.name} support`,
        }}
        thread={thread}
      />
    </>
  );
}

/** A conversation opened from the link in an email, without an account. */
export function ThreadLinkView({ token }: { token: string }) {
  const link = useQuery(api.support.thread_links.resolve, { token });
  if (link === null) {
    return (
      <LinkShell>
        <EmptyState
          className="flex-1"
          description="Open the most recent email about this conversation and use its link."
          headingLevel={1}
          icon={<LinkBreakIcon aria-hidden="true" />}
          title="This link is no longer valid"
        />
      </LinkShell>
    );
  }
  return (
    <LinkShell team={link?.organization}>
      <PortalColumn className="pt-6">
        {link ? (
          <LinkedThread link={link} token={token} />
        ) : (
          <ListSkeleton
            label="Loading the conversation"
            rows={3}
            shape="message"
          />
        )}
      </PortalColumn>
    </LinkShell>
  );
}
