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

  const write = (kind: ComposerMode, text: string) => {
    setChosen(kind);
    writeDraft({ conversationId, kind, text });
  };

  return {
    mode,
    setMode: (next: ComposerMode) => write(next, draft?.[next] ?? ""),
    setValue: (text: string) => write(mode, text),
    value: draft?.[mode] ?? "",
  };
}
