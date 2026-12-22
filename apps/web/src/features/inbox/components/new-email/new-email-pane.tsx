"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Skeleton } from "@ctrl-ui/react/ui/skeleton";
import { Heading } from "@ctrl-ui/react/ui/typography";
import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { ScrollPane } from "@/components/page/pane/scroll-pane";
import { EmailBlocker } from "@/features/inbox/components/new-email/email-blocker";
import { NewEmailForm } from "@/features/inbox/components/new-email/new-email-form";
import type {
  ConversationId,
  InboxTeam,
} from "@/features/inbox/lib/inbox-types";

interface NewEmailPaneProps {
  onLeave: () => void;
  onStarted: (id: ConversationId) => void;
  organization: InboxTeam["organization"];
}

function NewEmailSkeleton() {
  return (
    <div className="flex flex-col gap-4" role="status">
      <span className="sr-only">Checking whether you can send emails</span>
      <Skeleton aria-hidden="true" className="h-9 w-full" />
      <Skeleton aria-hidden="true" className="h-9 w-full" />
      <Skeleton aria-hidden="true" className="h-24 w-full" />
    </div>
  );
}

/** Writing to somebody who has not written to you yet. */
export function NewEmailPane({
  onLeave,
  onStarted,
  organization,
}: NewEmailPaneProps) {
  const status = useQuery(api.support.email.compose.getOutboundStatus, {
    organizationId: organization._id,
  });
  const blocker = status?.composeBlocker;
  if (blocker) {
    return <EmailBlocker blocker={blocker} orgSlug={organization.slug} />;
  }
  return (
    <ScrollPane contentClassName="mx-auto w-full max-w-180 gap-6 px-4 pt-5.5 pb-10 @3xl/detail:px-0">
      <div className="flex items-center justify-between gap-3">
        <Heading level={2} size="heading-3">
          Write an email
        </Heading>
        <Button onClick={onLeave} size="sm" variant="ghost">
          Leave it for later
        </Button>
      </div>
      {status === undefined ? (
        <NewEmailSkeleton />
      ) : (
        <NewEmailForm onStarted={onStarted} organizationId={organization._id} />
      )}
    </ScrollPane>
  );
}
