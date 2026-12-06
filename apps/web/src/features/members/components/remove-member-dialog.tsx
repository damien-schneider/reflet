import { Button } from "@ctrl-ui/react/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@ctrl-ui/react/ui/dialog";
import { Spinner } from "@ctrl-ui/react/ui/spinner";
import { toast } from "@ctrl-ui/react/ui/toast";
import { useState } from "react";
import { withPending } from "@/lib/with-pending";

interface RemoveMemberDialogProps {
  /** `isSelf` turns the removal into the viewer leaving the organization. */
  member: { id: string; isSelf: boolean; name: string } | null;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}

const COPY = {
  leave: {
    action: "Leave organization",
    failed: "Couldn’t leave the organization",
    pending: "Leaving…",
    title: "Leave organization",
  },
  remove: {
    action: "Remove member",
    failed: "Couldn’t remove the member",
    pending: "Removing…",
    title: "Remove member",
  },
} as const;

export function RemoveMemberDialog({
  member,
  onClose,
  onConfirm,
}: RemoveMemberDialogProps) {
  const [isRemoving, setIsRemoving] = useState(false);
  const copy = member?.isSelf ? COPY.leave : COPY.remove;

  const handleConfirm = () =>
    withPending(setIsRemoving, async () => {
      try {
        await onConfirm();
      } catch (error) {
        toast.error(error instanceof Error ? error.message : copy.failed);
      }
    });

  return (
    <Dialog onOpenChange={() => onClose()} open={!!member}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{copy.title}</DialogTitle>
          <DialogDescription>
            {member?.isSelf ? (
              "You lose access to this organization’s boards and data right away. You need a new invitation to rejoin."
            ) : (
              <>
                Remove <strong>{member?.name}</strong> from this organization?
                They lose access to its boards and data right away.
              </>
            )}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button onClick={onClose} variant="surface">
            Cancel
          </Button>
          <Button
            disabled={isRemoving}
            onClick={handleConfirm}
            tone="danger"
            variant="solid"
          >
            {isRemoving ? (
              <Spinner aria-hidden data-icon="inline-start" size="xs" />
            ) : null}
            {isRemoving ? copy.pending : copy.action}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
