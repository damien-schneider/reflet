"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@ctrl-ui/react/ui/dialog";
import { Field, FieldDescription, FieldLabel } from "@ctrl-ui/react/ui/field";
import { Input } from "@ctrl-ui/react/ui/input";
import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import { useId, useState } from "react";
import { DialogForm } from "@/components/ui/dialog-form";
import type { InboxConversation } from "@/features/inbox/lib/inbox-types";

interface ContactDialogProps {
  conversation: Pick<InboxConversation, "_id" | "guestEmail">;
  isOpen: boolean;
  onClose: () => void;
}

const savedMessage = (result: {
  confirmationRequired: boolean;
  retriesLastReply: boolean;
}): string => {
  if (result.confirmationRequired) {
    return "Saved. We asked them to confirm it. Your last reply is emailed once they do.";
  }
  return result.retriesLastReply
    ? "Saved. Your last reply is on its way there."
    : "Saved. Your next reply goes there.";
};

function ContactForm({
  conversation: { _id: conversationId, guestEmail },
  onClose,
}: Omit<ContactDialogProps, "isOpen">) {
  const id = useId();
  const changeEmail = useMutation(api.support.inbox.contact.changeGuestEmail);
  const [email, setEmail] = useState(guestEmail ?? "");
  return (
    <DialogForm
      failure="Couldn't save the address. Try again."
      findProblem={() => (email.trim() ? null : "Type an email address.")}
      onDone={onClose}
      onSubmit={async () => {
        const result = await changeEmail({ conversationId, email });
        toast.success(savedMessage(result));
      }}
      submitLabel="Save address"
    >
      <Field>
        <FieldLabel htmlFor={id}>Email</FieldLabel>
        <Input
          autoComplete="off"
          autoFocus
          id={id}
          onChange={(event) => setEmail(event.currentTarget.value)}
          placeholder="name@example.com"
          type="email"
          value={email}
        />
        <FieldDescription>
          Everything you write in this conversation can go there, so check the
          spelling.
        </FieldDescription>
      </Field>
    </DialogForm>
  );
}

/** For an address they mistyped, or one they told you in the chat. */
export function ContactDialog({
  conversation,
  isOpen,
  onClose,
}: ContactDialogProps) {
  return (
    <Dialog
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
      open={isOpen}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {conversation.guestEmail ? "Change their email" : "Add their email"}
          </DialogTitle>
          <DialogDescription>
            Your replies then reach them outside the chat too.
          </DialogDescription>
        </DialogHeader>
        {isOpen ? (
          <ContactForm conversation={conversation} onClose={onClose} />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
