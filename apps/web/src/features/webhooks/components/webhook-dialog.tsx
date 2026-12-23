"use client";

import { Input } from "@ctrl-ui/react/ui/input";
import { useState } from "react";
import { DialogForm } from "@/components/ui/form/dialog-form";
import { FormDialog } from "@/components/ui/form/form-dialog";
import { FormField } from "@/components/ui/form/form-field";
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

const problemsOf = ({ events, url }: WebhookInput) => ({
  events: events.length === 0 ? "Choose at least one event." : null,
  url: URL.canParse(url.trim())
    ? null
    : "Enter the whole address, like https://example.com/hooks/reflet.",
});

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
      onDone={onDone}
      onSubmit={() =>
        onSubmit({
          ...values,
          description: values.description.trim(),
          url: values.url.trim(),
        })
      }
      problems={problemsOf(values)}
      submitLabel={submitLabel}
    >
      <FormField label="Endpoint" name="url">
        <Input
          autoComplete="off"
          inputMode="url"
          onChange={(event) => edit({ url: event.target.value })}
          placeholder="https://example.com/hooks/reflet"
          spellCheck={false}
          value={values.url}
        />
      </FormField>
      <FormField isOptional label="Name" name="description">
        <Input
          autoComplete="off"
          onChange={(event) => edit({ description: event.target.value })}
          placeholder="Slack bridge"
          value={values.description}
        />
      </FormField>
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
    <FormDialog
      description="Reflet sends a signed POST to this address when one of the events happens."
      onOpenChange={onOpenChange}
      open={open}
      title={webhook ? "Edit webhook" : "New webhook"}
    >
      <WebhookForm
        initial={initial}
        onDone={() => onOpenChange(false)}
        onSubmit={onSubmit}
        submitLabel={webhook ? "Save webhook" : "Create webhook"}
      />
    </FormDialog>
  );
}
