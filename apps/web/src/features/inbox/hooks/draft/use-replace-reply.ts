import { useSetAtom } from "jotai";
import { showUndoToast } from "@/components/state/undo-toast";
import type { ConversationId } from "@/features/inbox/lib/inbox-types";
import { writeDraftAtom } from "@/store/inbox-drafts";

/** Writes the reply for somebody, and gives them back what they had. */
export function useReplaceReply(conversationId: ConversationId) {
  const writeDraft = useSetAtom(writeDraftAtom);
  const setReply = (text: string) =>
    writeDraft({ conversationId, kind: "reply", text });

  return (text: string) => {
    const replaced = setReply(text);
    if (replaced.trim()) {
      showUndoToast({
        message: "This replaced your draft",
        onUndo: () => setReply(replaced),
      });
    }
  };
}
