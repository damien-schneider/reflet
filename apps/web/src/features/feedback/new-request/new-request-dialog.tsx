"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@ctrl-ui/react/ui/dialog";
import { Spinner } from "@ctrl-ui/react/ui/spinner";
import {
  RequestChoices,
  TeamOnlyChoice,
} from "@/features/feedback/new-request/request-choices";
import { SimilarRequests } from "@/features/feedback/new-request/similar-requests";
import { useNewRequest } from "@/features/feedback/new-request/use-new-request";
import { RequestFields } from "@/features/feedback/workspace/request-fields";
import type { RequestWorkspace } from "@/features/feedback/workspace/types";

interface NewRequestDialogProps {
  onOpenChange: (isOpen: boolean) => void;
  open: boolean;
  workspace: RequestWorkspace;
}

function NewRequestForm({
  onOpenChange,
  workspace,
}: Omit<NewRequestDialogProps, "open">) {
  const request = useNewRequest(workspace, () => onOpenChange(false));
  const { draft, isSaving, save } = request;
  return (
    <form
      className="contents"
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
    >
      <DialogHeader>
        <DialogTitle>New request</DialogTitle>
      </DialogHeader>
      <DialogBody className="flex flex-col gap-3.5">
        <RequestFields
          description={draft.description}
          onChange={request.change}
          onSubmit={save}
          problem={request.problem}
          title={draft.title}
        />
        <SimilarRequests
          asker={draft.asker}
          onAddAsker={request.addAskerTo}
          title={draft.title}
          workspace={workspace}
        />
        <RequestChoices request={request} workspace={workspace} />
      </DialogBody>
      <DialogFooter>
        <TeamOnlyChoice request={request} />
        <DialogClose>Cancel</DialogClose>
        <Button
          aria-keyshortcuts="Meta+Enter Control+Enter"
          disabled={isSaving}
          type="submit"
          variant="solid"
        >
          {isSaving ? <Spinner size="xs" /> : null}
          Add request
        </Button>
      </DialogFooter>
    </form>
  );
}

export function NewRequestDialog({
  onOpenChange,
  open,
  workspace,
}: NewRequestDialogProps) {
  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className="[--cui-popup-dialog-max-inline-size:38rem]">
        <NewRequestForm onOpenChange={onOpenChange} workspace={workspace} />
      </DialogContent>
    </Dialog>
  );
}
