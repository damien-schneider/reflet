"use client";

import { Input } from "@ctrl-ui/react/ui/input";
import { DialogForm } from "@/components/ui/form/dialog-form";
import { FormDialog } from "@/components/ui/form/form-dialog";
import { FormField } from "@/components/ui/form/form-field";
import { RecordDialog } from "@/components/ui/form/record-dialog";
import { EventPicker } from "@/features/webhooks/components/event-picker";
import type { WebhookInput } from "@/features/webhooks/hooks/use-webhook-actions";
import { ALL_EVENTS } from "@/features/webhooks/lib/webhook-events";
import type { Webhook } from "@/features/webhooks/lib/webhook-facts";
import { useEdits } from "@/hooks/use-edits";
import type { OpenRecord } from "@/hooks/use-open-record";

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
  const { change: edit, values } = useEdits(initial);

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

const DESCRIPTION =
  "Reflet sends a signed POST to this address when one of the events happens.";

interface NewWebhookDialogProps {
  onOpenChange: (isOpen: boolean) => void;
  onSubmit: (input: WebhookInput) => Promise<void>;
  open: boolean;
}

export function NewWebhookDialog({
  onOpenChange,
  onSubmit,
  open,
}: NewWebhookDialogProps) {
  return (
    <FormDialog
      description={DESCRIPTION}
      onOpenChange={onOpenChange}
      open={open}
      title="New webhook"
    >
      <WebhookForm
        initial={NEW_WEBHOOK}
        onDone={() => onOpenChange(false)}
        onSubmit={onSubmit}
        submitLabel="Create webhook"
      />
    </FormDialog>
  );
}

const inputOf = ({ description, events, url }: Webhook): WebhookInput => ({
  description: description ?? "",
  events,
  url,
});

interface EditWebhookDialogProps {
  editing: OpenRecord<Webhook>;
  onSubmit: (webhookId: Webhook["_id"], input: WebhookInput) => Promise<void>;
}

export function EditWebhookDialog({
  editing,
  onSubmit,
}: EditWebhookDialogProps) {
  return (
    <RecordDialog
      description={DESCRIPTION}
      opened={editing}
      title={() => "Edit webhook"}
    >
      {(webhook) => (
        <WebhookForm
          initial={inputOf(webhook)}
          onDone={() => editing.onOpenChange(false)}
          onSubmit={(input) => onSubmit(webhook._id, input)}
          submitLabel="Save webhook"
        />
      )}
    </RecordDialog>
  );
}
