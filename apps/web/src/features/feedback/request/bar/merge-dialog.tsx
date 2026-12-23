"use client";

import { useRouter } from "next/navigation";
import { RequestFinder } from "@/components/request/find/request-finder";
import { FormDialog } from "@/components/ui/form/form-dialog";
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
    <FormDialog
      description="You see both side by side before anything moves."
      isWide
      onOpenChange={onOpenChange}
      open={open}
      title="Which request says the same?"
    >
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
    </FormDialog>
  );
}
