import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import type { SupportCredential } from "@reflet/backend/convex/support/access";
import { useMutation } from "convex/react";
import { MessageComposer } from "@/features/support/components/thread/message-composer";
import { useDraftFiles } from "@/features/support/hooks/use-draft-files";

interface ThreadReplyProps {
  conversationId: Id<"supportConversations">;
  credential?: SupportCredential;
  organizationId: Id<"organizations">;
}

/** A customer's answer, with their files. The team writes in the inbox. */
export function ThreadReply({
  conversationId,
  credential,
  organizationId,
}: ThreadReplyProps) {
  const files = useDraftFiles({ conversationId, credential, organizationId });
  const sendMessage = useMutation(api.support.messages.send);
  return (
    <MessageComposer
      field={{ label: "Reply", placeholder: "Reply to support…" }}
      files={files}
      onSend={async (body) => {
        await sendMessage({
          attachments: await files.finishUploads(),
          body,
          conversationId,
          credential,
        });
        files.clear();
      }}
    />
  );
}
