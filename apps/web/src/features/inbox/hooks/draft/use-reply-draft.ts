import { useAtomValue, useSetAtom } from "jotai";
import { useState } from "react";
import type { ComposerMode } from "@/components/message/composer/composer-copy";
import type { ConversationId } from "@/features/inbox/lib/inbox-types";
import { conversationDraftsAtom, writeDraftAtom } from "@/store/inbox-drafts";

/** Mount one per conversation (`key`), so the mode never follows you around. */
export function useReplyDraft(conversationId: ConversationId) {
  const draft = useAtomValue(conversationDraftsAtom)[conversationId];
  const writeDraft = useSetAtom(writeDraftAtom);
  /**
   * What opened stays open until the person says so. What is stored changes
   * under them: a note is emptied once it is saved, a suggestion comes late.
   */
  const [chosen, setChosen] = useState<ComposerMode | null>(null);
  if (chosen === null && draft) {
    setChosen(draft.mode);
  }
  const mode = chosen ?? draft?.mode ?? "reply";

  return {
    mode,
    setMode: (next: ComposerMode) => {
      setChosen(next);
      writeDraft({ conversationId, kind: next });
    },
    setValue: (text: string) =>
      writeDraft({ conversationId, kind: mode, text }),
    value: draft?.[mode] ?? "",
  };
}

export type ReplyDraft = ReturnType<typeof useReplyDraft>;
