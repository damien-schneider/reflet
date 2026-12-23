"use client";

import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import { DestructiveConfirmDialog } from "@/components/ui/destructive-confirm-dialog";
import type { Reply } from "@/features/feedback/request/thread/replies";
import { convexErrorMessage } from "@/lib/convex-error-message";
import { countText, wordFor } from "@/lib/count-words";

interface DeleteReplyDialogProps {
  /** How many replies there are to it. */
  answerCount: number;
  /** An admin deletes the replies to it too. Others only take back their own. */
  isAdmin: boolean;
  /** What the page calls it. The portal says "comment". */
  noun?: "comment" | "reply";
  onClose: () => void;
  reply: Reply | null;
}

const consequence = (count: number, isAdmin: boolean): string => {
  if (count === 0) {
    return "It is gone for good.";
  }
  if (!isAdmin) {
    return `It is gone for good. ${wordFor(count, "The reply to it stays.", "The replies to it stay.")}`;
  }
  return count === 1
    ? "The reply to it goes too. Both are gone for good."
    : `The ${countText(count)} replies to it go too. They are gone for good.`;
};

/** Nobody can bring a reply back, so this one asks first. */
export function DeleteReplyDialog({
  answerCount,
  isAdmin,
  noun = "reply",
  onClose,
  reply,
}: DeleteReplyDialogProps) {
  const remove = useMutation(api.feedback.comments.remove);
  const confirm = async () => {
    if (!reply) {
      return;
    }
    try {
      await remove({ id: reply._id });
    } catch (error) {
      toast.error(
        convexErrorMessage(error, `Couldn’t delete the ${noun}. Try again.`)
      );
    }
  };
  return (
    <DestructiveConfirmDialog
      confirmLabel={`Delete ${noun}`}
      description={consequence(answerCount, isAdmin)}
      onConfirm={confirm}
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          onClose();
        }
      }}
      open={reply !== null}
      title={`Delete this ${noun}?`}
    />
  );
}
