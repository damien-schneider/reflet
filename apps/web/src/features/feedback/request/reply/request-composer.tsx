"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import { XIcon } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import type { RefObject } from "react";
import { AttachmentList } from "@/components/message/attachment-list";
import { Composer } from "@/components/message/composer/composer";
import { useReach } from "@/features/feedback/request/answer/reach/use-reach";
import { replyAudience } from "@/features/feedback/request/reply/reply-audience";
import type { ReplyDraftState } from "@/features/feedback/request/reply/use-reply-draft";
import { useReplyFiles } from "@/features/feedback/request/reply/use-reply-files";
import { firstNameOf } from "@/features/feedback/workspace/request-person";
import type { RequestDetail } from "@/features/feedback/workspace/types";
import { NO_WORDS } from "@/store/requests";

interface AnsweringLineProps {
  name: string;
  onClear: () => void;
}

/** Which reply this one answers, and the way out of it. */
function AnsweringLine({ name, onClear }: AnsweringLineProps) {
  return (
    <div className="mb-1 flex items-center gap-1">
      <Text as="span" size="label" tone="muted">
        In reply to {name}
      </Text>
      <Button
        aria-label={`Don’t answer ${name}, reply to the request`}
        iconOnly
        onClick={onClear}
        size="xs"
        variant="quiet"
      >
        <XIcon aria-hidden="true" />
      </Button>
    </div>
  );
}

interface RequestComposerProps extends ReplyDraftState {
  inputRef: RefObject<HTMLTextAreaElement | null>;
  isSuggesting: boolean;
  /** Left out for people who may not ask for a drafted reply. */
  onSuggest?: () => void;
  request: RequestDetail;
}

export function RequestComposer({
  inputRef,
  isSuggesting,
  onSuggest,
  request,
  ...replyDraft
}: RequestComposerProps) {
  const { drafts, keepMode, setMode, write } = replyDraft;
  const { mode } = drafts;
  const draft = drafts[mode];
  const create = useMutation(api.feedback.comments.create);
  const reach = useReach(request._id);
  const { addFiles, attachments, isUploading, removeFile } =
    useReplyFiles(replyDraft);
  const recipientName = draft.replyTo?.name ?? firstNameOf(request.author);

  const send = async ({ text }: { text: string }) => {
    await create({
      attachments: [...draft.files],
      body: text,
      feedbackId: request._id,
      isInternal: mode === "note",
      parentId: draft.replyTo?.id,
    });
    write(mode, () => NO_WORDS);
  };

  return (
    <div id="reply-dock">
      {draft.replyTo ? (
        <AnsweringLine
          name={draft.replyTo.name}
          onClear={() => write(mode, () => ({ replyTo: null }))}
        />
      ) : null}
      <Composer
        accept="image/*"
        attachments={
          <AttachmentList attachments={attachments} onRemove={removeFile} />
        }
        audience={replyAudience(request, reach)}
        hasAttachments={draft.files.length > 0 && !isUploading}
        inputRef={inputRef}
        isSuggesting={isSuggesting}
        mode={mode}
        onFiles={addFiles}
        onModeChange={setMode}
        onSend={send}
        onSuggest={onSuggest}
        onValueChange={(text) => {
          keepMode();
          write(mode, () => ({ text }));
        }}
        placeholder={
          recipientName || mode === "note"
            ? undefined
            : "Reply to this request…"
        }
        recipientName={recipientName}
        sendLabel={mode === "note" ? undefined : "Reply"}
        value={draft.text}
      />
    </div>
  );
}
