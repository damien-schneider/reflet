"use client";

import { Field, FieldDescription, FieldLabel } from "@ctrl-ui/react/ui/field";
import { Input } from "@ctrl-ui/react/ui/input";
import { Textarea } from "@ctrl-ui/react/ui/textarea";
import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import { MAX_TITLE_LENGTH } from "@reflet/backend/convex/shared/constants";
import { useMutation } from "convex/react";
import { useId, useState } from "react";
import { DialogForm } from "@/components/ui/dialog-form";
import type { ConversationId } from "@/features/inbox/lib/inbox-types";

interface NewRequestFormProps {
  conversationId: ConversationId;
  initialDescription: string;
  initialTitle: string;
  onDone: () => void;
}

/** Filled from what they wrote. Rewriting it keeps private words private. */
export function NewRequestForm({
  conversationId,
  initialDescription,
  initialTitle,
  onDone,
}: NewRequestFormProps) {
  const id = useId();
  const create = useMutation(
    api.support.requests.mutations.createFromConversation
  );
  const [title, setTitle] = useState(initialTitle);
  const [description, setDescription] = useState(initialDescription);

  return (
    <DialogForm
      failure="Couldn’t create the request. Try again."
      findProblem={() => (title.trim() ? null : "Add a title.")}
      onDone={() => {
        toast.success("Request created and linked. It waits in review.");
        onDone();
      }}
      onSubmit={() => create({ conversationId, description, title })}
      submitLabel="Create request"
    >
      <Field>
        <FieldLabel htmlFor={`${id}-title`}>Title</FieldLabel>
        <Input
          autoFocus
          id={`${id}-title`}
          maxLength={MAX_TITLE_LENGTH}
          onChange={(event) => setTitle(event.currentTarget.value)}
          value={title}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor={`${id}-description`}>Details</FieldLabel>
        <Textarea
          id={`${id}-description`}
          onChange={(event) => setDescription(event.currentTarget.value)}
          rows={5}
          value={description}
        />
        <FieldDescription>
          These are the customer’s words. Take out anything private: once you
          approve the request, others may read it.
        </FieldDescription>
      </Field>
    </DialogForm>
  );
}
