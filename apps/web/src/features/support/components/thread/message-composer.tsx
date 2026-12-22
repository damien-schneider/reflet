"use client";

import type { RefObject } from "react";
import { useState } from "react";
import { Composer } from "@/components/message/composer/composer";
import { DraftFiles } from "@/features/support/components/thread/draft-files";
import type { DraftFilesState } from "@/features/support/hooks/use-draft-files";
import { ATTACHMENT_ACCEPT } from "@/features/support/lib/draft-files";

interface MessageComposerProps {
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
  field,
  files,
  isPage = false,
  onSend,
  ref,
}: MessageComposerProps) {
  const [draft, setDraft] = useState("");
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
      onValueChange={setDraft}
      placeholder={field.disabledReason ?? field.placeholder}
      sendLabel={isPage ? "Send reply" : "Send"}
      sendOnEnter={!isPage}
      value={draft}
    />
  );
}
