"use client";

import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useAtom } from "jotai";
import type { RefObject } from "react";
import { Composer } from "@/components/message/composer/composer";
import type { TextRest } from "@/components/message/composer/use-composer";
import { DraftFiles } from "@/features/support/components/thread/draft-files";
import type { DraftFilesState } from "@/features/support/hooks/use-draft-files";
import { ATTACHMENT_ACCEPT } from "@/features/support/lib/draft-files";
import { supportRepliesAtom } from "@/store/portal-drafts";

interface MessageComposerProps {
  /** What is not sent yet is still there after a reload. */
  conversationId: Id<"supportConversations">;
  field: {
    disabledReason?: string;
    label: string;
    placeholder: string;
  };
  /** Leave it out where a message cannot carry files. */
  files?: DraftFilesState;
  /** A page has room for a button in words, a panel keeps to one line. */
  isPage?: boolean;
  onSend: (body: string) => Promise<void>;
  ref?: RefObject<HTMLTextAreaElement | null>;
}

/**
 * What a customer writes with. In a panel Enter sends, like any chat. On a page
 * people write letters, so Enter starts a line and Ctrl or Cmd with it sends.
 */
export function MessageComposer({
  conversationId,
  field,
  files,
  isPage = false,
  onSend,
  ref,
}: MessageComposerProps) {
  const [drafts, setDraft] = useAtom(supportRepliesAtom);
  const write = (text: string | TextRest) =>
    setDraft({ id: conversationId, text });
  const attached = files?.files ?? [];
  return (
    <Composer
      accept={ATTACHMENT_ACCEPT}
      attachments={
        files && attached.length > 0 ? (
          <DraftFiles files={attached} onRemove={files.remove} />
        ) : undefined
      }
      disabledReason={field.disabledReason}
      hasAttachments={attached.length > 0}
      inputRef={ref}
      label={field.label}
      layout={isPage ? "stacked" : "inline"}
      onFiles={files?.add}
      onSend={({ text }) => onSend(text)}
      onSent={write}
      onValueChange={write}
      placeholder={field.disabledReason ?? field.placeholder}
      sendLabel={isPage ? "Send reply" : "Send"}
      sendOnEnter={!isPage}
      value={drafts[conversationId] ?? ""}
    />
  );
}
