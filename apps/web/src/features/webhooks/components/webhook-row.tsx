"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Switch } from "@ctrl-ui/react/ui/switch";
import { Text } from "@ctrl-ui/react/ui/typography";
import { PaperPlaneTilt, PencilSimple, Trash } from "@phosphor-icons/react";
import { useState } from "react";
import { DisclosureRow } from "@/components/list/rows/disclosure-row";
import { RowCell, RowTitle } from "@/components/list/rows/row-card";
import { DestructiveConfirmDialog } from "@/components/ui/destructive-confirm-dialog";
import { DeliveryList } from "@/features/webhooks/components/delivery-list";
import { DeliveryStatus } from "@/features/webhooks/components/delivery-status";
import { WebhookDialog } from "@/features/webhooks/components/webhook-dialog";
import type { WebhookActions } from "@/features/webhooks/hooks/use-webhook-actions";
import { summarizeEvents } from "@/features/webhooks/lib/webhook-events";
import type { Webhook } from "@/features/webhooks/lib/webhook-facts";
import {
  deliveryMoment,
  deliveryState,
  webhookLine,
  webhookName,
  webhookTrouble,
} from "@/features/webhooks/lib/webhook-facts";

export const WEBHOOK_COLUMNS = [
  "Endpoint",
  "Events",
  "Last delivery",
  "Active",
] as const;

export const WEBHOOK_GRID =
  "grid grid-cols-[minmax(0,1fr)_auto] md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_16rem_2.5rem]";

interface WebhookRowProps {
  actions: WebhookActions;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  webhook: Webhook;
}

function WebhookDetail({
  actions,
  webhook,
}: Omit<WebhookRowProps, "isOpen" | "onOpenChange">) {
  const [isEditing, setIsEditing] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const trouble = webhookTrouble(webhook);
  const name = webhookName(webhook);

  return (
    <div className="flex flex-col gap-3 px-4 pt-1 pb-5">
      {trouble ? (
        <Text as="p" className="text-pretty" tone="warning">
          {trouble}
        </Text>
      ) : null}
      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={() => actions.sendTest(webhook._id)} variant="surface">
          <PaperPlaneTilt aria-hidden="true" />
          Send test event
        </Button>
        <Button onClick={() => setIsEditing(true)} variant="ghost">
          <PencilSimple aria-hidden="true" />
          Edit
        </Button>
        <Button onClick={() => setIsDeleting(true)} variant="ghost">
          <Trash aria-hidden="true" />
          Delete
        </Button>
      </div>
      <DeliveryList onSendAgain={actions.sendAgain} webhookId={webhook._id} />
      <WebhookDialog
        onOpenChange={setIsEditing}
        onSubmit={(input) => actions.save(webhook._id, input)}
        open={isEditing}
        webhook={webhook}
      />
      <DestructiveConfirmDialog
        confirmLabel="Delete webhook"
        description="The endpoint stops getting events at once, and its deliveries and signing secret are deleted. This can’t be undone."
        onConfirm={() => actions.remove(webhook._id)}
        onOpenChange={setIsDeleting}
        open={isDeleting}
        title={`Delete ${name}?`}
      />
    </div>
  );
}

export function WebhookRow({
  actions,
  isOpen,
  onOpenChange,
  webhook,
}: WebhookRowProps) {
  const name = webhookName(webhook);
  const last = webhook.lastDelivery;
  return (
    <DisclosureRow
      detail={<WebhookDetail actions={actions} webhook={webhook} />}
      gridClass={WEBHOOK_GRID}
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      title={
        <RowTitle
          isQuiet={!webhook.isActive}
          sub={webhookLine(webhook)}
          title={name}
        />
      }
    >
      <RowCell className="max-md:order-2 max-md:col-span-2" label="Events">
        <Text className="truncate" tone="muted">
          {summarizeEvents(webhook.events)}
        </Text>
      </RowCell>
      <RowCell
        className="gap-3 max-md:order-3 max-md:col-span-2"
        label="Last delivery"
      >
        {last ? (
          <>
            <DeliveryStatus state={deliveryState(last)} />
            <Text className="truncate" tone="muted">
              {deliveryMoment(last)}
            </Text>
          </>
        ) : (
          <Text tone="muted">Nothing sent yet</Text>
        )}
      </RowCell>
      <RowCell className="max-md:order-1 max-md:justify-end" isControl>
        <Switch
          aria-label={`${name} is active`}
          checked={webhook.isActive}
          onCheckedChange={(isActive) => actions.setActive(webhook, isActive)}
        />
      </RowCell>
    </DisclosureRow>
  );
}
