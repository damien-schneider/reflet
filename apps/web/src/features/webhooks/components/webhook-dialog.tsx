"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@ctrl-ui/react/ui/dialog";
import { Field, FieldLabel } from "@ctrl-ui/react/ui/field";
import { Input } from "@ctrl-ui/react/ui/input";
import { useState } from "react";
import { DialogForm } from "@/components/ui/dialog-form";
import { EventPicker } from "@/features/webhooks/components/event-picker";
import type { WebhookInput } from "@/features/webhooks/hooks/use-webhook-actions";
import { ALL_EVENTS } from "@/features/webhooks/lib/webhook-events";
import type { Webhook } from "@/features/webhooks/lib/webhook-facts";

const NEW_WEBHOOK: WebhookInput = {
  description: "",
  events: ALL_EVENTS,
  url: "",
};

interface WebhookFormProps {
  initial: WebhookInput;
  onDone: () => void;
  onSubmit: (input: WebhookInput) => Promise<void>;
  submitLabel: string;
}

function findProblem({ events, url }: WebhookInput): string | null {
  if (!URL.canParse(url.trim())) {
    return "Enter the whole address, like https://example.com/hooks/reflet.";
  }
  return events.length === 0 ? "Choose at least one event." : null;
}

function WebhookForm({
  initial,
  onDone,
  onSubmit,
  submitLabel,
}: WebhookFormProps) {
  const [values, setValues] = useState(initial);
  const edit = (change: Partial<WebhookInput>) =>
    setValues({ ...values, ...change });

  return (
    <DialogForm
      failure="Couldn’t save the webhook. Try again."
      findProblem={() => findProblem(values)}
      onDone={onDone}
      onSubmit={() =>
        onSubmit({
          ...values,
          description: values.description.trim(),
          url: values.url.trim(),
        })
      }
      submitLabel={submitLabel}
    >
      <Field>
        <FieldLabel htmlFor="webhook-url">Endpoint</FieldLabel>
        <Input
          autoComplete="off"
          autoFocus
          id="webhook-url"
          inputMode="url"
          onChange={(event) => edit({ url: event.target.value })}
          placeholder="https://example.com/hooks/reflet"
          spellCheck={false}
          value={values.url}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor="webhook-name">Name, optional</FieldLabel>
        <Input
          autoComplete="off"
          id="webhook-name"
          onChange={(event) => edit({ description: event.target.value })}
          placeholder="Slack bridge"
          value={values.description}
        />
      </Field>
      <EventPicker
        events={values.events}
        onChange={(events) => edit({ events })}
      />
    </DialogForm>
  );
}

interface WebhookDialogProps {
  onOpenChange: (isOpen: boolean) => void;
  onSubmit: (input: WebhookInput) => Promise<void>;
  open: boolean;
  /** The one to edit. Without it the dialog makes a new one. */
  webhook?: Webhook;
}

export function WebhookDialog({
  onOpenChange,
  onSubmit,
  open,
  webhook,
}: WebhookDialogProps) {
  const initial = webhook
    ? {
        description: webhook.description ?? "",
        events: webhook.events,
        url: webhook.url,
      }
    : NEW_WEBHOOK;
  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{webhook ? "Edit webhook" : "New webhook"}</DialogTitle>
          <DialogDescription>
            Reflet sends a signed POST to this address when one of the events
            happens.
          </DialogDescription>
        </DialogHeader>
        <WebhookForm
          initial={initial}
          onDone={() => onOpenChange(false)}
          onSubmit={onSubmit}
          submitLabel={webhook ? "Save webhook" : "Create webhook"}
        />
      </DialogContent>
    </Dialog>
  );
}
