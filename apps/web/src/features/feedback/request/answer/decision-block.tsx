"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Spinner } from "@ctrl-ui/react/ui/spinner";
import { Textarea } from "@ctrl-ui/react/ui/textarea";
import { Text } from "@ctrl-ui/react/ui/typography";
import { api } from "@reflet/backend/convex/_generated/api";
import { MAX_DECISION_LENGTH } from "@reflet/backend/convex/shared/constants";
import { useMutation } from "convex/react";
import { useState } from "react";
import { PersonAvatar } from "@/components/person/person-avatar";
import { FormRefusal } from "@/components/ui/form/form-refusal";
import { PaneBlock } from "@/features/feedback/request/answer/pane-block";
import { momentInSentence } from "@/features/feedback/request/head/asked-text";
import { toPerson } from "@/features/feedback/workspace/request-person";
import type { RequestDetail } from "@/features/feedback/workspace/types";
import { useKeptEdits } from "@/hooks/use-kept-edits";
import { convexErrorMessage } from "@/lib/convex-error-message";
import { isModEnter } from "@/lib/mod-enter";
import { personFirstName, personName } from "@/lib/person";
import { takeFocus } from "@/lib/take-focus";
import { withPending } from "@/lib/with-pending";
import { decisionEditsAtom } from "@/store/requests";

interface DecisionEditorProps {
  /** Not when it is open by itself, for words from an earlier visit. */
  isAskedFor: boolean;
  onDone: () => void;
  request: RequestDetail;
}

const useDecisionEdits = ({ _id: id, decision }: RequestDetail) =>
  useKeptEdits(decisionEditsAtom, { id, live: { decision: decision ?? "" } });

function useDecisionEditor({
  onDone,
  request,
}: Pick<DecisionEditorProps, "onDone" | "request">) {
  const { change, discard, hasEdits, values } = useDecisionEdits(request);
  const text = values.decision;
  const [problem, setProblem] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const save = useMutation(api.feedback.decision.save);

  const close = () => {
    discard();
    onDone();
  };

  const submit = async () => {
    if (isSaving) {
      return;
    }
    if (text.trim() === (request.decision ?? "")) {
      close();
      return;
    }
    try {
      await withPending(setIsSaving, () =>
        save({ decision: text, feedbackId: request._id })
      );
      close();
    } catch (error) {
      setProblem(
        convexErrorMessage(
          error,
          "Couldn’t save. Your text is still here. Try again."
        )
      );
    }
  };
  const write = (decision: string) => change({ decision });
  return { close, hasEdits, isSaving, problem, submit, text, write };
}

function DecisionEditor(props: DecisionEditorProps) {
  const { close, hasEdits, isSaving, problem, submit, text, write } =
    useDecisionEditor(props);
  return (
    <div className="flex flex-col gap-2">
      <Textarea
        aria-label="What we decided"
        maxLength={MAX_DECISION_LENGTH}
        onChange={(event) => write(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.stopPropagation();
            // Escape puts nothing in the bin. Cancel does.
            if (!hasEdits) {
              close();
            }
          }
          if (isModEnter(event)) {
            event.preventDefault();
            submit();
          }
        }}
        placeholder="What you will do, or why you won’t."
        ref={props.isAskedFor ? takeFocus : undefined}
        rows={4}
        value={text}
      />
      <div className="flex items-center gap-1.5">
        <Button
          aria-keyshortcuts="Meta+Enter Control+Enter"
          disabled={isSaving}
          focusableWhenDisabled
          onClick={submit}
          variant="solid"
        >
          {isSaving ? <Spinner size="xs" /> : null}
          Save
        </Button>
        <Button onClick={close} variant="ghost">
          Cancel
        </Button>
        <Text as="span" className="ml-auto" size="caption" tone="muted">
          Only your team sees it
        </Text>
      </div>
      <FormRefusal>{problem}</FormRefusal>
    </div>
  );
}

function DecisionByline({ request }: Pick<DecisionEditorProps, "request">) {
  const { decisionAuthor, decisionUpdatedAt } = request;
  if (!(decisionAuthor && decisionUpdatedAt)) {
    return null;
  }
  const author = toPerson(decisionAuthor);
  return (
    <span className="flex items-center gap-1.5">
      <PersonAvatar person={author} size={18} />
      <Text as="span" size="caption" suppressHydrationWarning tone="muted">
        Written by {personFirstName(author) ?? personName(author)},{" "}
        {momentInSentence(decisionUpdatedAt)}
      </Text>
    </span>
  );
}

/** The answer in the words of the team, for the team. Focus comes back to it. */
export function DecisionBlock({
  request,
}: Pick<DecisionEditorProps, "request">) {
  const [step, setStep] = useState<"edited" | "editing" | "read">("read");
  const { hasEdits } = useDecisionEdits(request);
  const { decision } = request;
  const edit = () => setStep("editing");
  if (step === "editing" || hasEdits) {
    return (
      <PaneBlock label="What we decided">
        <DecisionEditor
          isAskedFor={step === "editing"}
          onDone={() => setStep("edited")}
          request={request}
        />
      </PaneBlock>
    );
  }
  if (!decision) {
    return (
      <PaneBlock label="What we decided">
        <Button
          className="-ml-2 self-start [--cui-button-padding-inline:0.5rem]"
          onClick={edit}
          ref={step === "edited" ? takeFocus : undefined}
          variant="quiet"
        >
          Write down what you decided
        </Button>
      </PaneBlock>
    );
  }
  return (
    <PaneBlock
      action={
        <Button
          aria-label="Edit what we decided"
          onClick={edit}
          ref={step === "edited" ? takeFocus : undefined}
          size="xs"
          variant="quiet"
        >
          Edit
        </Button>
      }
      label="What we decided"
    >
      <Text className="break-words whitespace-pre-wrap" tone="foreground">
        {decision}
      </Text>
      <DecisionByline request={request} />
    </PaneBlock>
  );
}
