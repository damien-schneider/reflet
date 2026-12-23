"use client";

import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "@ctrl-ui/react/ui/responsive-dialog";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useState } from "react";
import { RequestFinder } from "@/components/request/find/request-finder";
import { NewRequestForm } from "@/features/inbox/components/request/new-request-form";
import { useRequestLink } from "@/features/inbox/hooks/use-request-link";
import type { InboxConversation } from "@/features/inbox/lib/inbox-types";
import type { RequestSource } from "@/features/inbox/lib/request/request-draft";
import {
  draftTitle,
  searchText,
} from "@/features/inbox/lib/request/request-draft";

interface RequestDialogProps {
  conversation: InboxConversation;
  onClose: () => void;
  organizationId: Id<"organizations">;
  /** What the request comes from. Null keeps the dialog closed. */
  source: RequestSource | null;
}

function RequestSteps({
  conversation,
  onClose,
  organizationId,
  source,
}: RequestDialogProps & { source: RequestSource }) {
  const [newTitle, setNewTitle] = useState<string | null>(null);
  const { link } = useRequestLink(conversation);

  if (newTitle !== null) {
    return (
      <>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>New request</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            It goes to review first, linked to this conversation. Nobody outside
            your team sees it until you approve it.
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <NewRequestForm
          conversationId={conversation._id}
          initialDescription={source.body}
          initialTitle={newTitle}
          onDone={onClose}
        />
      </>
    );
  }
  return (
    <>
      <ResponsiveDialogHeader>
        <ResponsiveDialogTitle>Link a request</ResponsiveDialogTitle>
        <ResponsiveDialogDescription>
          It stays at the top of the conversation, with its stage and votes.
        </ResponsiveDialogDescription>
      </ResponsiveDialogHeader>
      <RequestFinder
        about={searchText(source)}
        onCreate={(typed) => setNewTitle(typed || draftTitle(source))}
        onPick={({ _id, title }) => {
          onClose();
          link({ id: _id, title });
        }}
        organizationId={organizationId}
        suggested={{
          heading: "Closest to this conversation",
          nothing: "No request looks like this one yet.",
        }}
      />
    </>
  );
}

export function RequestDialog(props: RequestDialogProps) {
  const { onClose, source } = props;
  return (
    <ResponsiveDialog
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          onClose();
        }
      }}
      open={source !== null}
    >
      <ResponsiveDialogContent>
        {source ? <RequestSteps {...props} source={source} /> : null}
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}
