"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@ctrl-ui/react/ui/dialog";
import { useRouter } from "next/navigation";
import { RequestFinder } from "@/components/request/find/request-finder";
import { compareHref } from "@/features/feedback/workspace/request-links";
import type {
  RequestDetail,
  RequestWorkspace,
} from "@/features/feedback/workspace/types";

interface MergeDialogProps {
  onOpenChange: (isOpen: boolean) => void;
  open: boolean;
  request: RequestDetail;
  workspace: RequestWorkspace;
}

/** Picks the other request. Both are compared before anything moves. */
export function MergeDialog({
  onOpenChange,
  open,
  request,
  workspace,
}: MergeDialogProps) {
  const router = useRouter();
  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className="[--cui-popup-dialog-max-inline-size:34rem]">
        <DialogHeader>
          <DialogTitle>Which request says the same?</DialogTitle>
          <DialogDescription>
            You see both side by side before anything moves.
          </DialogDescription>
        </DialogHeader>
        <RequestFinder
          onPick={({ _id }) =>
            router.push(
              compareHref(workspace.slug, {
                firstId: request._id,
                secondId: _id,
              })
            )
          }
          organizationId={workspace.id}
          similarTo={request._id}
        />
      </DialogContent>
    </Dialog>
  );
}
