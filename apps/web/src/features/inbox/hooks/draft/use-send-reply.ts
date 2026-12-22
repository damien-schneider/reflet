import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import type { ComposerMode } from "@/components/message/composer/composer-copy";
import type { ConversationId } from "@/features/inbox/lib/inbox-types";
import type { DraftFilesState } from "@/features/support/hooks/use-draft-files";

/** Sends a reply with its files, or keeps a note for the team. */
export function useSendReply(
  conversationId: ConversationId,
  files: DraftFilesState
) {
  const sendMessage = useMutation(api.support.messages.send);
  const addNote = useMutation(api.support.notes.mutations.add);

  return async ({ mode, text }: { mode: ComposerMode; text: string }) => {
    if (mode === "note") {
      await addNote({ body: text, conversationId });
      return;
    }
    await sendMessage({
      attachments: await files.finishUploads(),
      body: text,
      conversationId,
    });
    files.clear();
  };
}
