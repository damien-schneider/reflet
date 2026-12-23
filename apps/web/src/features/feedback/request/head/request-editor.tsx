"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Spinner } from "@ctrl-ui/react/ui/spinner";
import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import { useState } from "react";
import { showUndoToast } from "@/components/state/undo-toast";
import type { RequestText } from "@/features/feedback/workspace/fields/request-fields";
import { RequestFields } from "@/features/feedback/workspace/fields/request-fields";
import { titleProblem } from "@/features/feedback/workspace/fields/request-title";
import type { RequestDetail } from "@/features/feedback/workspace/types";
import { convexErrorMessage } from "@/lib/convex-error-message";
import { submitWith } from "@/lib/submit-with";
import { withPending } from "@/lib/with-pending";

interface RequestEditorProps {
  onDone: () => void;
  request: RequestDetail;
}

/** Only what differs, so nothing else is written over on the way back. */
const changesBetween = (
  before: RequestText,
  after: RequestText
): Partial<RequestText> => ({
  ...(before.description === after.description
    ? {}
    : { description: after.description }),
  ...(before.title === after.title ? {} : { title: after.title }),
});

const changedText = (changed: Partial<RequestText>): string => {
  if (changed.title === undefined) {
    return "Description changed";
  }
  return changed.description === undefined
    ? "Title changed"
    : "Request changed";
};

function useRequestEditor({ onDone, request }: RequestEditorProps) {
  const { _id: id, description, title } = request;
  const before: RequestText = { description, title };
  const [text, setText] = useState(before);
  const [problem, setProblem] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const update = useMutation(api.feedback.mutations.update);
  const written = { ...text, title: text.title.trim() };
  const changed = changesBetween(before, written);
  const hasChanged = Object.keys(changed).length > 0;

  const save = async () => {
    if (!hasChanged) {
      onDone();
      return;
    }
    const issue = titleProblem(text.title);
    if (issue) {
      setProblem(issue);
      return;
    }
    try {
      await withPending(setIsSaving, () => update({ ...changed, id }));
      onDone();
      showUndoToast({
        message: changedText(changed),
        onUndo: () => update({ ...changesBetween(written, before), id }),
      });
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
        by={props.request.author.kind}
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
