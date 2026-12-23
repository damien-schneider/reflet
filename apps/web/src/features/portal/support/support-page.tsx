"use client";

import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { Skeleton } from "@ctrl-ui/react/ui/skeleton";
import { PencilSimpleLineIcon } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { ListSkeleton } from "@/components/list/list-skeleton";
import type {
  Portal,
  PortalRequest,
} from "@/features/portal/lib/portal-request";
import type { WayBack } from "@/features/portal/shell/frame/back-bar";
import { PortalPageHead } from "@/features/portal/shell/frame/page-head";
import { PortalPage } from "@/features/portal/shell/frame/portal-frame";
import type { PortalViewer } from "@/features/portal/shell/nav/use-portal-viewer";
import { usePortalViewer } from "@/features/portal/shell/nav/use-portal-viewer";
import { SupportAside } from "@/features/portal/support/support-aside";
import { SupportGate } from "@/features/portal/support/support-gate";
import type { SupportProfile } from "@/features/portal/support/support-words";
import { ContactForm } from "@/features/support/components/desk/contact-form";
import { ConversationRows } from "@/features/support/components/desk/conversation-rows";
import type { CustomerConversation } from "@/features/support/hooks/use-customer-conversations";
import { useCustomerConversations } from "@/features/support/hooks/use-customer-conversations";

const accountOf = (viewer: PortalViewer): string | null | undefined => {
  if (viewer.kind === "unknown") {
    return undefined;
  }
  return viewer.kind === "person" ? (viewer.person.email ?? null) : null;
};

interface ContactProps {
  back?: WayBack;
  portal: Portal;
  viewer: PortalViewer;
}

function Contact({ back, portal, viewer }: ContactProps) {
  const router = useRouter();
  return (
    <>
      <PortalPageHead back={back} title="How can we help?" />
      <ContactForm
        account={accountOf(viewer)}
        onStarted={(id) => router.push(portal.links.conversation(id))}
        team={portal.org}
      />
    </>
  );
}

function Conversations({
  conversations,
  portal: { links, org },
}: {
  conversations: readonly CustomerConversation[];
  portal: Portal;
}) {
  return (
    <>
      <PortalPageHead
        actions={
          <ButtonLink
            className="pointer-coarse:min-h-11"
            render={<Link href={links.contact} />}
            size="md"
            variant="solid"
          >
            <PencilSimpleLineIcon aria-hidden="true" />
            New message
          </ButtonLink>
        }
        title="Your conversations"
      />
      <ConversationRows
        conversations={conversations}
        target={{ hrefOf: links.conversation }}
        teamName={org.name}
      />
    </>
  );
}

/** Somebody without a conversation goes straight to writing one. */
function Overview({
  portal,
  viewer,
}: {
  portal: Portal;
  viewer: PortalViewer;
}) {
  const { conversations } = useCustomerConversations(portal.org);
  if (conversations === undefined) {
    return (
      <>
        <Skeleton className="h-9 w-64 max-w-full" />
        <ListSkeleton
          label="Loading your conversations"
          rows={3}
          shape="table"
        />
      </>
    );
  }
  return conversations.length > 0 ? (
    <Conversations conversations={conversations} portal={portal} />
  ) : (
    <Contact portal={portal} viewer={viewer} />
  );
}

function Frame({
  children,
  portal,
  profile,
}: {
  children: (viewer: PortalViewer) => ReactNode;
  portal: Portal;
  profile: SupportProfile | null;
}) {
  const viewer = usePortalViewer(portal);
  const live = useQuery(api.support.profile.queries.get, {
    organizationId: portal.org._id,
  });
  return (
    <PortalPage className="grid content-start gap-x-15 gap-y-14 md:grid-cols-[minmax(0,1fr)_17.375rem]">
      <div className="flex min-w-0 flex-col gap-6">{children(viewer)}</div>
      <SupportAside portal={portal} profile={live ?? profile} viewer={viewer} />
    </PortalPage>
  );
}

interface SupportPageProps {
  profile: SupportProfile | null;
  request: PortalRequest;
}

/** What somebody asked before, or a first message. */
export function SupportPage({ profile, request }: SupportPageProps) {
  return (
    <SupportGate request={request}>
      {(portal) => (
        <Frame portal={portal} profile={profile}>
          {(viewer) => <Overview portal={portal} viewer={viewer} />}
        </Frame>
      )}
    </SupportGate>
  );
}

/** A new message, also for somebody who wrote before. */
export function ContactPage({ profile, request }: SupportPageProps) {
  return (
    <SupportGate request={request}>
      {(portal) => (
        <Frame portal={portal} profile={profile}>
          {(viewer) => (
            <Contact
              back={{
                href: portal.links.support,
                label: "your conversations",
              }}
              portal={portal}
              viewer={viewer}
            />
          )}
        </Frame>
      )}
    </SupportGate>
  );
}
