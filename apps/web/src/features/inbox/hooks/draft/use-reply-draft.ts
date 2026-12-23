import { useAtomValue, useSetAtom } from "jotai";
import { useState } from "react";
import type { ComposerMode } from "@/components/message/composer/composer-copy";
import type { ConversationId } from "@/features/inbox/lib/inbox-types";
import { conversationDraftsAtom, writeDraftAtom } from "@/store/inbox-drafts";

/** Mount one per conversation (`key`), so the mode never follows you around. */
export function useReplyDraft(conversationId: ConversationId) {
  const draft = useAtomValue(conversationDraftsAtom)[conversationId];
  const writeDraft = useSetAtom(writeDraftAtom);
  /** Emptying a note must not turn what is typed next into a reply. */
  const [chosen, setChosen] = useState<ComposerMode | null>(null);
  const mode = chosen ?? draft?.mode ?? "reply";

  return {
    mode,
    setMode: (next: ComposerMode) => {
      setChosen(next);
      writeDraft({ conversationId, kind: next, text: draft?.[next] ?? "" });
    },
    /** What is stored is emptied by then, also when the other one is open. */
    setValue: (text: string) => {
      setChosen((open) => open ?? mode);
      writeDraft({ conversationId, kind: mode, text });
    },
    value: draft?.[mode] ?? "",
  };
}
