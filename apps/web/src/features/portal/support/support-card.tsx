"use client";

import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import { ChatCircleIcon } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useQuery } from "convex/react";
import Link from "next/link";
import { ArrowLink } from "@/components/list/arrow-link";
import { RelativeAge } from "@/components/list/relative-age";
import type { Portal } from "@/features/portal/lib/portal-request";
import { PortalMark } from "@/features/portal/shell/portal-mark";
import {
  replyFacts,
  whoReplies,
} from "@/features/portal/support/support-words";
import type { CustomerConversation } from "@/features/support/hooks/use-customer-conversations";
import { useCustomerConversations } from "@/features/support/hooks/use-customer-conversations";

const NO_CONVERSATIONS: CustomerConversation[] = [];

const isOpen = ({ status }: CustomerConversation): boolean =>
  status === "open" || status === "awaiting_reply";

/** An answer that waits in another conversation, in the team's own words. */
function WaitingAnswer({
  conversation: { _id, lastMessageAt, lastMessagePreview },
  portal,
}: {
  conversation: CustomerConversation;
  portal: Portal;
}) {
  return (
    <Link
      className="border-olive flex flex-col gap-0.5 rounded-r-sm border-s-2 ps-3"
      href={portal.links.conversation(_id)}
    >
      <Text as="span" className="line-clamp-2 break-words" size="label">
        “{lastMessagePreview}”
      </Text>
      <Text as="span" size="label" tone="muted">
        New reply, <RelativeAge at={lastMessageAt} inSentence />
      </Text>
    </Link>
  );
}

interface SupportCardProps {
  /** The conversation the card opens from. */
  openId: Id<"supportConversations">;
  portal: Portal;
}

/** Who answers behind the name of the team, and what else is open with them. */
export function SupportCard({ openId, portal }: SupportCardProps) {
  const { links, org } = portal;
  const profile = useQuery(api.support.profile.queries.get, {
    organizationId: org._id,
  });
  const { conversations = NO_CONVERSATIONS } = useCustomerConversations(org);
  const openCount = conversations.filter(isOpen).length;
  const waiting = conversations.find(
    ({ _id, lastMessagePreview, userUnreadCount }) =>
      _id !== openId && userUnreadCount > 0 && lastMessagePreview
  );
  const facts = [
    ...replyFacts(profile),
    ...(openCount > 1 ? [`${openCount} conversations open with you`] : []),
  ];
  return (
    <div className="flex flex-col gap-3.5 p-5" data-scale="portal">
      <PortalMark org={org} size="profile" />
      <div className="flex flex-col gap-0.5">
        <div className="flex min-w-0 items-baseline gap-2">
          <Heading
            className="min-w-0 break-words"
            level={2}
            size="body-lg"
            weight="semibold"
          >
            {org.name} support
          </Heading>
          <Text as="span" size="micro" tone="muted" weight="semibold">
            Team
          </Text>
        </div>
        <Text as="p" className="text-pretty" size="label" tone="muted">
          {whoReplies(profile ?? { members: [] }, org.name)}
        </Text>
      </div>
      {facts.length > 0 ? (
        <ul className="flex flex-col gap-0.5">
          {facts.map((fact) => (
            <Text as="li" className="text-pretty" key={fact} size="label">
              {fact}
            </Text>
          ))}
        </ul>
      ) : null}
      <div className="flex gap-4">
        <ArrowLink href={links.roadmap}>Roadmap</ArrowLink>
        <ArrowLink href={links.changelog}>Changelog</ArrowLink>
      </div>
      {waiting ? (
        <WaitingAnswer conversation={waiting} portal={portal} />
      ) : null}
      <div className="flex gap-2">
        <ButtonLink
          className="flex-1"
          render={<Link href={links.support} />}
          variant="surface"
        >
          All conversations
        </ButtonLink>
        <ButtonLink
          aria-label="New message"
          iconOnly
          render={<Link href={links.contact} />}
          variant="surface"
        >
          <ChatCircleIcon aria-hidden="true" />
        </ButtonLink>
      </div>
    </div>
  );
}
