"use client";

import { Input } from "@ctrl-ui/react/ui/input";
import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useState } from "react";
import { DialogForm } from "@/components/ui/form/dialog-form";
import { FormDialog } from "@/components/ui/form/form-dialog";
import { FormField } from "@/components/ui/form/form-field";
import type { InboxConversation } from "@/features/inbox/lib/inbox-types";

interface ContactDialogProps {
  conversation: Pick<InboxConversation, "_id" | "guestEmail">;
  isOpen: boolean;
  onClose: () => void;
}

const savedMessage = ({
  confirmationRequired,
  retriesLastReply,
}: FunctionReturnType<
  typeof api.support.inbox.contact.changeGuestEmail
>): string => {
  if (confirmationRequired) {
    return `Saved. We asked them to confirm it. Your ${retriesLastReply ? "last" : "next"} reply is emailed once they do.`;
  }
  return retriesLastReply
    ? "Saved. Your last reply is on its way there."
    : "Saved. Your next reply goes there.";
};

function ContactForm({
  conversation: { _id: conversationId, guestEmail },
  onClose,
}: Omit<ContactDialogProps, "isOpen">) {
  const changeEmail = useMutation(api.support.inbox.contact.changeGuestEmail);
  const [email, setEmail] = useState(guestEmail ?? "");
  return (
    <DialogForm
      failure="Couldn’t save the address. Try again."
      onDone={onClose}
      onSubmit={async () => {
        const result = await changeEmail({ conversationId, email });
        toast.success(savedMessage(result));
      }}
      problems={{ email: email.trim() ? null : "Type an email address." }}
      submitLabel="Save address"
    >
      <FormField
        hint="Everything you write in this conversation can go there, so check the spelling."
        label="Email"
        name="email"
      >
        <Input
          autoComplete="off"
          onChange={(event) => setEmail(event.currentTarget.value)}
          placeholder="name@example.com"
          type="email"
          value={email}
        />
      </FormField>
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
    <FormDialog
      description="Your replies then reach them outside the chat too."
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
      open={isOpen}
      title={conversation.guestEmail ? "Change their email" : "Add their email"}
    >
      {isOpen ? (
        <ContactForm conversation={conversation} onClose={onClose} />
      ) : null}
    </FormDialog>
  );
}
