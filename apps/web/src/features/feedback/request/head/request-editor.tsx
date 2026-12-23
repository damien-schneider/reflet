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
import { useKeptEdits } from "@/hooks/use-kept-edits";
import { convexErrorMessage } from "@/lib/convex-error-message";
import { changesFrom, hasChanges, sameFields } from "@/lib/draft-changes";
import { submitWith } from "@/lib/submit-with";
import { takeFocus } from "@/lib/take-focus";
import { withPending } from "@/lib/with-pending";
import { requestTextEditsAtom } from "@/store/requests";

interface RequestEditorProps {
  /** Not when it is open by itself, for edits from an earlier visit. */
  isAskedFor: boolean;
  onDone: () => void;
  request: RequestDetail;
}

const changedText = (changed: Partial<RequestText>): string => {
  if (changed.title === undefined) {
    return "Description changed";
  }
  return changed.description === undefined
    ? "Title changed"
    : "Request changed";
};

function useRequestEditor({
  onDone,
  request,
}: Pick<RequestEditorProps, "onDone" | "request">) {
  const { _id: id, description, title } = request;
  const live: RequestText = { description, title };
  const {
    change: edit,
    discard,
    opened,
    settle,
    values: text,
  } = useKeptEdits(requestTextEditsAtom, { id, live });
  const [problem, setProblem] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const update = useMutation(api.feedback.mutations.update);
  const changed = changesFrom(opened, { ...text, title: text.title.trim() });
  const hasChanged = hasChanges(changed);

  const close = () => {
    discard();
    onDone();
  };

  const save = async () => {
    if (isSaving) {
      return;
    }
    if (!hasChanged) {
      close();
      return;
    }
    const issue = titleProblem(text.title);
    if (issue) {
      setProblem(issue);
      return;
    }
    try {
      await withPending(setIsSaving, () => update({ ...changed, id }));
      settle(changesFrom(opened, text));
      onDone();
      showUndoToast({
        message: changedText(changed),
        onUndo: () => update({ ...sameFields(live, changed), id }),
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
    edit(next);
  };
  return { change, close, hasChanged, isSaving, problem, save, text };
}

/** Takes the place of the title and the words while somebody edits them. */
export function RequestEditor(props: RequestEditorProps) {
  const { change, close, hasChanged, isSaving, problem, save, text } =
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
        titleRef={props.isAskedFor ? takeFocus : undefined}
      />
      <div className="flex justify-end gap-2">
        <Button onClick={close} variant="surface">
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
