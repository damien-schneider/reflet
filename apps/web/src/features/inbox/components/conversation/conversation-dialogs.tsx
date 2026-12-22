import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { ContactDialog } from "@/features/inbox/components/person/contact-dialog";
import { RequestDialog } from "@/features/inbox/components/request/request-dialog";
import type { InboxConversation } from "@/features/inbox/lib/inbox-types";
import type { RequestSource } from "@/features/inbox/lib/request/request-draft";

export type ConversationDialog =
  { kind: "contact" } | { kind: "request"; source: RequestSource };

interface ConversationDialogsProps {
  conversation: InboxConversation;
  dialog: ConversationDialog | null;
  onClose: () => void;
  organizationId: Id<"organizations">;
}

/** One at a time, so one state says which. */
export function ConversationDialogs({
  conversation,
  dialog,
  onClose,
  organizationId,
}: ConversationDialogsProps) {
  return (
    <>
      <RequestDialog
        conversation={conversation}
        onClose={onClose}
        organizationId={organizationId}
        source={dialog?.kind === "request" ? dialog.source : null}
      />
      <ContactDialog
        conversation={conversation}
        isOpen={dialog?.kind === "contact"}
        onClose={onClose}
      />
    </>
  );
}
