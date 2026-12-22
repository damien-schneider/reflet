"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Spinner } from "@ctrl-ui/react/ui/spinner";
import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import { useState } from "react";
import type { RequestText } from "@/features/feedback/workspace/request-fields";
import { RequestFields } from "@/features/feedback/workspace/request-fields";
import type { RequestDetail } from "@/features/feedback/workspace/types";
import { convexErrorMessage } from "@/lib/convex-error-message";
import { submitWith } from "@/lib/submit-with";
import { withPending } from "@/lib/with-pending";

const MIN_TITLE = 3;

interface RequestEditorProps {
  onDone: () => void;
  request: RequestDetail;
}

function useRequestEditor({ onDone, request }: RequestEditorProps) {
  const { description, title } = request;
  const [text, setText] = useState<RequestText>({ description, title });
  const [problem, setProblem] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const update = useMutation(api.feedback.mutations.update);
  const hasChanged = text.title !== title || text.description !== description;

  const save = async () => {
    if (!hasChanged) {
      onDone();
      return;
    }
    if (text.title.trim().length < MIN_TITLE) {
      setProblem("Give it a title of at least 3 letters.");
      return;
    }
    try {
      await withPending(setIsSaving, () =>
        update({
          description: text.description,
          id: request._id,
          title: text.title.trim(),
        })
      );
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

  const change = (next: Partial<RequestText>) => {
    setProblem(null);
    setText((current) => ({ ...current, ...next }));
  };
  return { change, hasChanged, isSaving, problem, save, text };
}

/** Takes the place of the title and the words while somebody edits them. */
export function RequestEditor(props: RequestEditorProps) {
  const { change, hasChanged, isSaving, problem, save, text } =
    useRequestEditor(props);
  return (
    <form
      aria-label="Edit the request"
      className="flex flex-col gap-3"
      onSubmit={submitWith(save)}
    >
      <h1 className="sr-only">{props.request.title}</h1>
      <RequestFields
        {...text}
        onChange={change}
        onSubmit={save}
        problem={problem}
      />
      <div className="flex justify-end gap-2">
        <Button onClick={props.onDone} variant="surface">
          Cancel
        </Button>
        <Button
          aria-keyshortcuts="Meta+Enter Control+Enter"
          disabled={!hasChanged || isSaving}
          focusableWhenDisabled
          type="submit"
          variant="solid"
        >
          {isSaving ? <Spinner size="xs" /> : null}
          Save
        </Button>
      </div>
    </form>
  );
}
