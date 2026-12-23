"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import {
  ResponsiveDialogBody,
  ResponsiveDialogClose,
  ResponsiveDialogFooter,
} from "@ctrl-ui/react/ui/responsive-dialog";
import { Spinner } from "@ctrl-ui/react/ui/spinner";
import { useRef } from "react";
import { FormDialog } from "@/components/ui/form/form-dialog";
import {
  RequestChoices,
  TeamOnlyChoice,
} from "@/features/feedback/new-request/request-choices";
import type { DraftStage } from "@/features/feedback/new-request/request-draft";
import { askerName } from "@/features/feedback/new-request/request-draft";
import { MoveSimilar } from "@/features/feedback/new-request/similar/move-similar";
import { SimilarRequests } from "@/features/feedback/new-request/similar/similar-requests";
import { useSimilarRequests } from "@/features/feedback/new-request/similar/use-similar-requests";
import type { NewRequest } from "@/features/feedback/new-request/use-new-request";
import { useNewRequest } from "@/features/feedback/new-request/use-new-request";
import { RequestFields } from "@/features/feedback/workspace/fields/request-fields";
import { titleProblem } from "@/features/feedback/workspace/fields/request-title";
import { requestHref } from "@/features/feedback/workspace/request-links";
import type {
  RequestCard,
  WorkspaceRef,
} from "@/features/feedback/workspace/types";
import { useLeaveSignal } from "@/hooks/use-leave-signal";
import { submitWith } from "@/lib/submit-with";

interface NewRequestDialogProps {
  /** Given by the board: a request starts in a stage there, or moves to it. */
  board?: {
    onMove: (request: RequestCard, stage: DraftStage) => void;
    startStage?: DraftStage;
  };
  onOpenChange: (isOpen: boolean) => void;
  open: boolean;
  workspace: WorkspaceRef;
}

interface AlreadyAskedProps
  extends Pick<NewRequestDialogProps, "board" | "workspace"> {
  onDone: () => void;
  request: NewRequest;
}

/** The customer, or the stage, can go to a request that is there already. */
function AlreadyAsked({
  board,
  onDone,
  request: { addAskerTo, discard, draft },
  workspace,
}: AlreadyAskedProps) {
  const similar = useSimilarRequests(workspace.id, draft.title);
  const { stage } = draft;
  const name = draft.asker ? askerName(draft.asker) : null;

  const actionFor = (request: RequestCard) => {
    if (name) {
      return (
        <Button
          aria-label={`Add ${name} to ${request.title}`}
          onClick={() => addAskerTo(request)}
          size="xs"
          variant="surface"
        >
          {`Add ${name}`}
        </Button>
      );
    }
    return board && stage ? (
      <MoveSimilar
        onMove={() => {
          board.onMove(request, stage);
          discard();
          onDone();
        }}
        request={request}
        stage={stage}
      >
        {`Move to ${stage.name}`}
      </MoveSimilar>
    ) : null;
  };

  return (
    <SimilarRequests
      action={actionFor}
      hrefOf={(requestId) => requestHref(workspace.slug, requestId)}
      requests={similar}
    >
      {name
        ? `Somebody asked for this before. Add ${name} there?`
        : "Somebody may have asked for this already."}
    </SimilarRequests>
  );
}

interface NewRequestFormProps extends Omit<NewRequestDialogProps, "open"> {
  leaveSignal: () => AbortSignal;
}

function NewRequestForm({
  board,
  leaveSignal,
  onOpenChange,
  workspace,
}: NewRequestFormProps) {
  const close = () => onOpenChange(false);
  const request = useNewRequest({
    leaveSignal,
    onDone: close,
    startStage: board?.startStage,
    workspace,
  });
  const { draft, isSaving, save } = request;
  const titleRef = useRef<HTMLTextAreaElement>(null);

  /** Saving says what is wrong with the title, so that is where to go on. */
  const submit = () => {
    if (titleProblem(draft.title)) {
      titleRef.current?.focus();
    }
    save();
  };

  return (
    <form className="contents" onSubmit={(event) => submitWith(submit)(event)}>
      <ResponsiveDialogBody className="flex flex-col gap-3.5">
        <RequestFields
          by="team"
          description={draft.description}
          onChange={request.change}
          onSubmit={submit}
          problem={request.problem}
          title={draft.title}
          titleRef={titleRef}
        />
        <AlreadyAsked
          board={board}
          onDone={close}
          request={request}
          workspace={workspace}
        />
        <RequestChoices request={request} workspace={workspace} />
      </ResponsiveDialogBody>
      <ResponsiveDialogFooter>
        <TeamOnlyChoice request={request} />
        {/* Closing any other way keeps the words for later. */}
        <ResponsiveDialogClose onClick={request.discard}>
          Cancel
        </ResponsiveDialogClose>
        <Button
          aria-keyshortcuts="Meta+Enter Control+Enter"
          disabled={isSaving}
          focusableWhenDisabled
          type="submit"
          variant="solid"
        >
          {isSaving ? <Spinner size="xs" /> : null}
          Add request
        </Button>
      </ResponsiveDialogFooter>
    </form>
  );
}

/** The one way to write a request down, from the list and from the board. */
export function NewRequestDialog({
  onOpenChange,
  open,
  ...form
}: NewRequestDialogProps) {
  const leaveSignal = useLeaveSignal(open);
  return (
    <FormDialog
      isWide
      onOpenChange={onOpenChange}
      open={open}
      title="New request"
    >
      <NewRequestForm
        leaveSignal={leaveSignal}
        onOpenChange={onOpenChange}
        {...form}
      />
    </FormDialog>
  );
}
