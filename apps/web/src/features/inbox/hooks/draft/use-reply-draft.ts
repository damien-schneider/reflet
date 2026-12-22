import { useAtomValue, useSetAtom } from "jotai";
import { useState } from "react";
import type { ComposerMode } from "@/components/message/composer/composer-copy";
import type { ConversationId } from "@/features/inbox/lib/inbox-types";
import { conversationDraftsAtom, writeDraftAtom } from "@/store/inbox-drafts";

/** Mount one per conversation (`key`), so the mode never follows you around. */
export function useReplyDraft(conversationId: ConversationId) {
  const draft = useAtomValue(conversationDraftsAtom)[conversationId];
  const writeDraft = useSetAtom(writeDraftAtom);
  const [mode, setMode] = useState<ComposerMode>(() =>
    draft?.note && !draft.reply ? "note" : "reply"
  );

  return {
    mode,
    reply: draft?.reply ?? "",
    setMode,
    setReply: (text: string) =>
      writeDraft({ conversationId, kind: "reply", text }),
    setValue: (text: string) =>
      writeDraft({ conversationId, kind: mode, text }),
    value: draft?.[mode] ?? "",
  };
}
