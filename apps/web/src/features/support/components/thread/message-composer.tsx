"use client";

import {
  ChatComposer,
  ChatComposerShell,
  ChatComposerSubmit,
  ChatComposerTextarea,
  ChatComposerToolbar,
} from "@ctrl-ui/react/chat-composer";
import { cn } from "@ctrl-ui/react/lib/cn";
import { PaperPlaneRight } from "@phosphor-icons/react";
import type { RefObject } from "react";
import { useId, useState } from "react";
import { sendFailureMessage } from "@/features/support/lib/send-failure-message";

interface MessageComposerProps {
  field: {
    disabledReason?: string;
    label: string;
    placeholder: string;
  };
  onSend: (body: string) => Promise<void>;
  ref?: RefObject<HTMLTextAreaElement | null>;
}

export function MessageComposer({ field, onSend, ref }: MessageComposerProps) {
  const [draft, setDraft] = useState("");
  const [sendError, setSendError] = useState<string | null>(null);
  const errorId = useId();

  const sendDraft = async ({ value }: { value: string }) => {
    setSendError(null);
    setDraft("");
    try {
      await onSend(value);
    } catch (error) {
      setDraft((current) => current || value);
      setSendError(sendFailureMessage(error));
    }
  };

  return (
    <div className="mx-auto w-full max-w-3xl min-w-0 px-4 pb-4">
      <ChatComposer
        density="compact"
        disabled={field.disabledReason !== undefined}
        onSubmit={sendDraft}
        onValueChange={setDraft}
        value={draft}
      >
        <ChatComposerShell>
          <ChatComposerTextarea
            aria-describedby={sendError ? errorId : undefined}
            aria-label={field.label}
            enterKeyHint="send"
            placeholder={field.disabledReason ?? field.placeholder}
            ref={ref}
            rows={1}
          />
          <ChatComposerToolbar>
            <span
              className={cn(
                "text-caption text-muted-foreground ps-1 pointer-coarse:invisible",
                field.disabledReason !== undefined && "invisible"
              )}
            >
              Enter to send · Shift + Enter for a new line
            </span>
            <ChatComposerSubmit aria-label="Send message" iconOnly>
              <PaperPlaneRight aria-hidden weight="fill" />
            </ChatComposerSubmit>
          </ChatComposerToolbar>
        </ChatComposerShell>
        {sendError && (
          <p
            className="text-destructive-text text-label mt-2"
            id={errorId}
            role="alert"
          >
            {sendError}
          </p>
        )}
      </ChatComposer>
    </div>
  );
}
