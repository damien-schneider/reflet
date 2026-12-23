"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@ctrl-ui/react/ui/tooltip";
import { TrashIcon } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import { Message } from "@/components/message/message";
import { MessageTime } from "@/components/message/message-time";
import { showUndoToast } from "@/components/state/undo-toast";
import type {
  ConversationId,
  InboxNote,
} from "@/features/inbox/lib/inbox-types";
import { orToast } from "@/features/inbox/lib/or-toast";
import { MessageText } from "@/features/support/components/thread/message/message-text";

interface ThreadNoteProps {
  className?: string;
  conversationId: ConversationId;
  hiddenFrom: string;
  note: InboxNote;
}

function RemoveNote({
  conversationId,
  note,
}: Pick<ThreadNoteProps, "conversationId" | "note">) {
  const remove = useMutation(api.support.notes.mutations.remove);
  const add = useMutation(api.support.notes.mutations.add);
  const removeNote = async () => {
    const isRemoved = await orToast(
      () => remove({ noteId: note._id }),
      "Couldn’t remove the note. Try again."
    );
    if (isRemoved) {
      showUndoToast({
        message: "The note is removed",
        onUndo: () => add({ body: note.body, conversationId }),
      });
    }
  };
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            aria-label="Remove this note"
            iconOnly
            onClick={removeNote}
            size="sm"
            variant="ghost"
          />
        }
      >
        <TrashIcon aria-hidden="true" />
      </TooltipTrigger>
      <TooltipContent>Remove this note</TooltipContent>
    </Tooltip>
  );
}

/** Sits on its own ground with a lock, so it never reads as a reply. */
export function ThreadNote({
  className,
  conversationId,
  hiddenFrom,
  note,
}: ThreadNoteProps) {
  return (
    <Message
      actions={
        note.isOwn ? (
          <RemoveNote conversationId={conversationId} note={note} />
        ) : undefined
      }
      author={{ avatarUrl: note.author.image, name: note.author.name }}
      className={className}
      hiddenFrom={hiddenFrom}
      time={<MessageTime format="clock" sentAt={note.createdAt} />}
      tone="note"
    >
      <MessageText body={note.body} />
    </Message>
  );
}
