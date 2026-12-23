"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Spinner } from "@ctrl-ui/react/ui/spinner";
import { Textarea } from "@ctrl-ui/react/ui/textarea";
import { api } from "@reflet/backend/convex/_generated/api";
import { MAX_COMMENT_LENGTH } from "@reflet/backend/convex/shared/constants";
import { useMutation } from "convex/react";
import { useState } from "react";
import { FormRefusal } from "@/components/ui/form/form-refusal";
import type { Reply } from "@/features/feedback/request/thread/replies";
import { convexErrorMessage } from "@/lib/convex-error-message";
import { isModEnter } from "@/lib/mod-enter";
import { takeFocus } from "@/lib/take-focus";
import { withPending } from "@/lib/with-pending";

interface ReplyEditorProps {
  /** What the page calls it. The portal says "comment". */
  noun?: "comment" | "reply";
  onDone: () => void;
  reply: Reply;
}

function useReplyEditor({ onDone, reply }: ReplyEditorProps) {
  const [text, setText] = useState(reply.body);
  const [problem, setProblem] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const update = useMutation(api.feedback.comments.update);
  const body = text.trim();
  const canSave =
    body !== reply.body && (body !== "" || reply.attachments.length > 0);

  const save = async () => {
    if (!canSave || isSaving) {
      return;
    }
    try {
      await withPending(setIsSaving, () => update({ body, id: reply._id }));
      onDone();
    } catch (error) {
      setProblem(
        convexErrorMessage(
          error,
          "Couldn’t save. Your text is still here. Try again."
        )
      );
    }
  };
  return { canSave, isSaving, problem, save, setText, text };
}

/** Takes the place of the words of a reply while its author changes them. */
export function ReplyEditor(props: ReplyEditorProps) {
  const { canSave, isSaving, problem, save, setText, text } =
    useReplyEditor(props);
  return (
    <div className="flex flex-col gap-2 pt-1">
      <Textarea
        aria-label={`Edit your ${props.noun ?? "reply"}`}
        maxLength={MAX_COMMENT_LENGTH}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.stopPropagation();
            props.onDone();
          }
          if (isModEnter(event)) {
            event.preventDefault();
            save();
          }
        }}
        readOnly={isSaving}
        ref={takeFocus}
        rows={3}
        value={text}
      />
      <div className="flex items-center gap-2">
        <Button
          disabled={!canSave || isSaving}
          focusableWhenDisabled
          onClick={save}
          variant="solid"
        >
          {isSaving ? <Spinner size="xs" /> : null}
          Save
        </Button>
        <Button onClick={props.onDone} variant="ghost">
          Cancel
        </Button>
        <FormRefusal>{problem}</FormRefusal>
      </div>
    </div>
  );
}
