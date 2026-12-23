"use client";

import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import { LinkBreakIcon } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import type { ReactNode } from "react";
import { ListSkeleton } from "@/components/list/list-skeleton";
import { missingTitle } from "@/components/state/missing-title";
import { PortalPage } from "@/features/portal/shell/frame/portal-frame";
import { PortalMark } from "@/features/portal/shell/portal-mark";
import { SoloStatus } from "@/features/portal/shell/solo-status";
import { PageThread } from "@/features/support/components/thread/page-thread";
import {
  LinkShell,
  useLinkShell,
} from "@/features/support/components/thread-link/link-shell";
import { ThreadEmailToggle } from "@/features/support/components/thread-link/thread-email-toggle";
import { useLinkedOrg } from "@/features/support/hooks/use-linked-org";
import type { ThreadAddress } from "@/features/support/hooks/use-thread";
import { useThread } from "@/features/support/hooks/use-thread";
import { conversationTitle } from "@/features/support/lib/customer-words";

type ThreadLink = NonNullable<
  FunctionReturnType<typeof api.support.thread_links.resolve>
>;

/** The address is right, and what it led to is gone. */
function ThreadGone({ link: { organization } }: { link: ThreadLink }) {
  return (
    <SoloStatus
      icon={LinkBreakIcon}
      shell={useLinkShell(organization)}
      title={missingTitle("conversation")}
      tone="danger"
    >
      It was removed, or this link no longer opens it. You can always write to{" "}
      {organization.name} again.
    </SoloStatus>
  );
}

function LoadingThread() {
  return (
    <ListSkeleton label="Loading the conversation" rows={3} shape="message" />
  );
}

function ThreadFrame({
  children,
  link,
}: {
  children: ReactNode;
  link?: ThreadLink;
}) {
  return (
    <LinkShell team={link?.organization}>
      <PortalPage width="column">{children}</PortalPage>
    </LinkShell>
  );
}

function OpenThread({
  conversation,
  link,
  messages,
  thread,
}: {
  conversation: NonNullable<ReturnType<typeof useThread>["conversation"]>;
  link: ThreadLink;
  messages: ReturnType<typeof useThread>["messages"];
  thread: ThreadAddress & { credential: { token: string } };
}) {
  const org = useLinkedOrg(link.organization.slug);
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
        footnote={<ThreadEmailToggle token={thread.credential.token} />}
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

function LinkedThread({ link, token }: { link: ThreadLink; token: string }) {
  const thread = {
    credential: { kind: "thread", token },
    id: link.conversationId,
  } as const;
  const { conversation, messages } = useThread(thread);
  if (conversation === null) {
    return <ThreadGone link={link} />;
  }
  return (
    <ThreadFrame link={link}>
      {conversation ? (
        <OpenThread
          conversation={conversation}
          link={link}
          messages={messages}
          thread={thread}
        />
      ) : (
        <LoadingThread />
      )}
    </ThreadFrame>
  );
}

/** A conversation opened from the link in an email, without an account. */
export function ThreadLinkView({ token }: { token: string }) {
  const link = useQuery(api.support.thread_links.resolve, { token });
  if (link === undefined) {
    return (
      <ThreadFrame>
        <LoadingThread />
      </ThreadFrame>
    );
  }
  return link ? (
    <LinkedThread link={link} token={token} />
  ) : (
    <SoloStatus
      icon={LinkBreakIcon}
      title="This link no longer works"
      tone="danger"
    >
      Open the latest email about this conversation and use the link in it.
    </SoloStatus>
  );
}
