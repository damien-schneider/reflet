import { useSetAtom } from "jotai";
import { showUndoToast } from "@/components/state/undo-toast";
import type { ConversationId } from "@/features/inbox/lib/inbox-types";
import {
  fillReplyAtom,
  openDraftAtom,
  writeDraftAtom,
} from "@/store/inbox-drafts";

/** Writes the reply for somebody, and gives them back what they had. */
export function useReplaceReply(conversationId: ConversationId) {
  const writeDraft = useSetAtom(writeDraftAtom);
  const fillReply = useSetAtom(fillReplyAtom);
  const openDraft = useSetAtom(openDraftAtom);
  const setReply = (text: string) =>
    writeDraft({ conversationId, kind: "reply", text });
  const offerUndo = (replaced: string) => {
    if (replaced.trim()) {
      showUndoToast({
        message: "This replaced your draft",
        onUndo: () => setReply(replaced),
      });
    }
  };

  return {
    /** For an answer that comes late. False when they wrote something since. */
    fill: (text: string): boolean => {
      const replaced = fillReply({ conversationId, text });
      offerUndo(replaced ?? "");
      return replaced !== null;
    },
    /** For somebody who asks for it now: the reply opens, also over a note. */
    replace: (text: string) => {
      offerUndo(setReply(text));
      openDraft({ conversationId, kind: "reply" });
    },
  };
}
