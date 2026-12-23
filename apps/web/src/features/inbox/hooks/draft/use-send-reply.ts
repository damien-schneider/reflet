import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import { useSetAtom } from "jotai";
import { useRef } from "react";
import type { ComposerMode } from "@/components/message/composer/composer-copy";
import type { ConversationId } from "@/features/inbox/lib/inbox-types";
import type { DraftFilesState } from "@/features/support/hooks/use-draft-files";
import { stopAwaitingAtom } from "@/store/inbox-drafts";

/** Sends a reply with its files, or keeps a note for the team. */
export function useSendReply(
  conversationId: ConversationId,
  files: DraftFilesState
) {
  const sendMessage = useMutation(api.support.messages.send);
  const addNote = useMutation(api.support.notes.mutations.add);
  const stopAwaiting = useSetAtom(stopAwaitingAtom);
  const lastReplyRef = useRef<Promise<unknown>>(null);

  const reply = async (body: string) => {
    await sendMessage({
      attachments: await files.finishUploads(),
      body,
      conversationId,
    });
    files.clear();
  };

  const send = async ({ mode, text }: { mode: ComposerMode; text: string }) => {
    if (mode === "note") {
      await addNote({ body: text, conversationId });
      return;
    }
    // A suggestion that comes now would replace words that are on their way.
    stopAwaiting(conversationId);
    const sending = reply(text);
    lastReplyRef.current = sending.catch(() => undefined);
    await sending;
  };

  return {
    send,
    /** Resolves once no reply is on its way, whether it arrived or not. */
    whenSettled: async () => {
      await lastReplyRef.current;
    },
  };
}
