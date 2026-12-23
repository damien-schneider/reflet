import { useAtomValue, useSetAtom } from "jotai";
import { useEffect } from "react";
import type { ComposerMode } from "@/components/message/composer/composer-copy";
import type { TextRest } from "@/components/message/composer/use-composer";
import type { ConversationId } from "@/features/inbox/lib/inbox-types";
import {
  conversationDraftsAtom,
  openDraftAtom,
  openKindsAtom,
  showDraftsAtom,
  writeDraftAtom,
} from "@/store/inbox-drafts";

/** The reply and the note of the conversation on screen. */
export function useReplyDraft(conversationId: ConversationId) {
  const draft = useAtomValue(conversationDraftsAtom)[conversationId];
  const open = useAtomValue(openKindsAtom)[conversationId];
  const openDraft = useSetAtom(openDraftAtom);
  const showDrafts = useSetAtom(showDraftsAtom);
  const writeDraft = useSetAtom(writeDraftAtom);
  const mode = open ?? draft?.mode ?? "reply";

  useEffect(() => showDrafts(conversationId), [conversationId, showDrafts]);

  return {
    mode,
    setMode: (kind: ComposerMode) => openDraft({ conversationId, kind }),
    setValue: (text: string | TextRest) =>
      writeDraft({ conversationId, kind: mode, text }),
    value: draft?.[mode] ?? "",
  };
}
