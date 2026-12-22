"use client";

import { Button, ButtonLink } from "@ctrl-ui/react/ui/button";
import { Field, FieldLabel } from "@ctrl-ui/react/ui/field";
import { Input } from "@ctrl-ui/react/ui/input";
import { Spinner } from "@ctrl-ui/react/ui/spinner";
import { ArrowSquareOut } from "@phosphor-icons/react";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import Link from "next/link";
import type { FormEvent } from "react";
import { useState } from "react";
import { SecretOnceBanner } from "@/components/secret-once-banner";
import { DestructiveConfirmDialog } from "@/components/ui/destructive-confirm-dialog";
import { SettingsSection } from "@/features/project/components/settings-page";
import type { WebhookEvent } from "@/features/webhooks/lib/webhook-events";
import { ALL_EVENTS } from "@/features/webhooks/lib/webhook-events";
import type { CreateWebhookInput } from "../hooks/use-webhooks";
import { useWebhooks } from "../hooks/use-webhooks";
import { WebhookDeliveries } from "./webhook-deliveries";
import { WebhookEventsFieldset } from "./webhook-events-fieldset";
import { WebhookList } from "./webhook-list";

interface WebhooksSettingsProps {
  organizationId: Id<"organizations">;
}

export function WebhooksSettings({ organizationId }: WebhooksSettingsProps) {
  const {
    create,
    deliveries,
    dismissSecret,
    isCreating,
    newSecret,
    remove,
    sendTest,
    update,
    webhooks,
  } = useWebhooks(organizationId);
  const [webhookToDelete, setWebhookToDelete] =
    useState<Id<"organizationWebhooks"> | null>(null);

  return (
    <>
      <SettingsSection
        actions={
          <ButtonLink
            render={
              <Link href="/docs/api#webhooks" rel="noopener" target="_blank" />
            }
            size="sm"
            variant="ghost"
          >
            Webhook docs
            <ArrowSquareOut aria-hidden />
          </ButtonLink>
        }
        description="Send signed events to your own endpoint when feedback changes."
        title="Webhooks"
      >
        {newSecret ? (
          <SecretOnceBanner
            onDismiss={dismissSecret}
            secret={newSecret}
            title="Save your signing secret now"
          />
        ) : null}
        <WebhookForm create={create} isCreating={isCreating} />
        <WebhookList
          actions={{
            onDelete: setWebhookToDelete,
            onSaveEvents: (id, events) => update(id, { events }),
            onSendTest: sendTest,
            onToggle: (id, isActive) => update(id, { isActive }),
          }}
          webhooks={webhooks}
        />
      </SettingsSection>

      {deliveries && deliveries.length > 0 ? (
        <SettingsSection
          description="The most recent delivery attempts across all endpoints."
          title="Recent deliveries"
        >
          <WebhookDeliveries
            deliveries={deliveries}
            webhooks={webhooks ?? []}
          />
        </SettingsSection>
      ) : null}

      <DestructiveConfirmDialog
        confirmLabel="Delete webhook"
        description="Pending deliveries are dropped and the endpoint stops receiving events right away."
        onConfirm={() => {
          if (webhookToDelete) {
            remove(webhookToDelete);
          }
        }}
        onOpenChange={(open) => {
          if (!open) {
            setWebhookToDelete(null);
          }
        }}
        open={webhookToDelete !== null}
        title="Delete webhook?"
      />
    </>
  );
}

function WebhookForm({
  create,
  isCreating,
}: {
  create: (input: CreateWebhookInput) => Promise<boolean>;
  isCreating: boolean;
}) {
  const [url, setUrl] = useState("");
  const [description, setDescription] = useState("");
  const [events, setEvents] = useState<WebhookEvent[]>(ALL_EVENTS);

  const handleSubmit = async (formEvent: FormEvent) => {
    formEvent.preventDefault();
    const created = await create({
      description: description.trim() || undefined,
      events,
      url: url.trim(),
    });
    if (created) {
      setUrl("");
      setDescription("");
    }
  };

  const canSubmit = !isCreating && url.trim().length > 0 && events.length > 0;

  return (
    <form className="flex flex-col gap-6" onSubmit={handleSubmit}>
      <div className="flex flex-col gap-4">
        <Field>
          <FieldLabel htmlFor="webhook-url">Webhook URL</FieldLabel>
          <Input
            autoComplete="off"
            id="webhook-url"
            inputMode="url"
            onChange={(event) => setUrl(event.target.value)}
            placeholder="https://example.com/hooks/reflet"
            spellCheck={false}
            type="url"
            value={url}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="webhook-description">
            Description (optional)
          </FieldLabel>
          <Input
            id="webhook-description"
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Production Slack bridge"
            value={description}
          />
        </Field>
        <WebhookEventsFieldset
          events={events}
          idPrefix="new-webhook"
          onChange={setEvents}
        />
      </div>
      <div className="flex items-center justify-end">
        <Button
          disabled={!canSubmit}
          tone="primary"
          type="submit"
          variant="solid"
        >
          {isCreating ? (
            <Spinner aria-hidden data-icon="inline-start" size="xs" />
          ) : null}
          {isCreating ? "Creating…" : "Add webhook"}
        </Button>
      </div>
    </form>
  );
}
