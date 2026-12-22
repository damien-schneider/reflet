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
import { EMPTY_DRAFT } from "@/store/requests";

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
  change,
  draft,
  inputRef,
  isSuggesting,
  onSuggest,
  request,
}: RequestComposerProps) {
  const create = useMutation(api.feedback.comments.create);
  const reach = useReach(request._id);
  const { addFiles, attachments, isUploading, removeFile } = useReplyFiles({
    change,
    draft,
  });
  const recipientName = draft.replyTo?.name ?? firstNameOf(request.author);

  const send = async ({ text }: { text: string }) => {
    await create({
      attachments: [...draft.files],
      body: text,
      feedbackId: request._id,
      isInternal: draft.mode === "note",
      parentId: draft.replyTo?.id,
    });
    change({ ...EMPTY_DRAFT, mode: draft.mode });
  };

  return (
    <div>
      {draft.replyTo ? (
        <AnsweringLine
          name={draft.replyTo.name}
          onClear={() => change({ replyTo: null })}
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
        mode={draft.mode}
        onFiles={addFiles}
        onModeChange={(mode) => change({ mode })}
        onSend={send}
        onSuggest={onSuggest}
        onValueChange={(text) => change({ text })}
        placeholder={
          recipientName || draft.mode === "note"
            ? undefined
            : "Reply to this request…"
        }
        recipientName={recipientName}
        sendLabel={draft.mode === "note" ? undefined : "Reply"}
        value={draft.text}
      />
    </div>
  );
}
