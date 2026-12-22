"use client";

import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@ctrl-ui/react/ui/dialog";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useState } from "react";
import { NewRequestForm } from "@/features/inbox/components/request/new-request-form";
import { RequestSearch } from "@/features/inbox/components/request/request-search";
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
        <DialogHeader>
          <DialogTitle>New request</DialogTitle>
          <DialogDescription>
            It goes to review first, linked to this conversation. Nobody outside
            your team sees it until you approve it.
          </DialogDescription>
        </DialogHeader>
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
      <DialogHeader>
        <DialogTitle>Link a request</DialogTitle>
        <DialogDescription>
          It stays at the top of the conversation, with its stage and votes.
        </DialogDescription>
      </DialogHeader>
      <DialogBody>
        <RequestSearch
          about={searchText(source)}
          onCreate={(typed) => setNewTitle(typed || draftTitle(source))}
          onSelect={(request) => {
            onClose();
            link(request);
          }}
          organizationId={organizationId}
        />
      </DialogBody>
    </>
  );
}

export function RequestDialog(props: RequestDialogProps) {
  const { onClose, source } = props;
  return (
    <Dialog
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          onClose();
        }
      }}
      open={source !== null}
    >
      <DialogContent className="max-w-lg">
        {source ? <RequestSteps {...props} source={source} /> : null}
      </DialogContent>
    </Dialog>
  );
}
