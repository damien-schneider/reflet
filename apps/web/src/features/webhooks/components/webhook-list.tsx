import { Badge } from "@ctrl-ui/react/ui/badge";
import { Button } from "@ctrl-ui/react/ui/button";
import { Card, CardContent } from "@ctrl-ui/react/ui/card";
import { Skeleton } from "@ctrl-ui/react/ui/skeleton";
import { Switch } from "@ctrl-ui/react/ui/switch";
import {
  PaperPlaneTilt,
  PauseCircle,
  PencilSimple,
  Trash,
  Warning,
} from "@phosphor-icons/react";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useState } from "react";
import type { WebhookEvent } from "@/features/webhooks/lib/webhook-events";
import { withPending } from "@/lib/with-pending";
import type { WebhookListItem } from "../hooks/use-webhooks";
import { WebhookEventsFieldset } from "./webhook-events-fieldset";

type WebhookId = Id<"organizationWebhooks">;

export interface WebhookActions {
  onDelete: (id: WebhookId) => void;
  onSaveEvents: (id: WebhookId, events: WebhookEvent[]) => Promise<boolean>;
  onSendTest: (id: WebhookId) => void;
  onToggle: (id: WebhookId, isActive: boolean) => void;
}

export function WebhookList({
  actions,
  webhooks,
}: {
  actions: WebhookActions;
  webhooks: WebhookListItem[] | undefined;
}) {
  if (webhooks === undefined) {
    return <Skeleton aria-busy="true" className="h-24 w-full" />;
  }
  if (webhooks.length === 0) {
    return (
      <p className="text-body text-muted-foreground">
        No webhooks yet. Add an endpoint above to start receiving events.
      </p>
    );
  }
  return (
    <ul className="flex flex-col gap-3">
      {webhooks.map((webhook) => (
        <li key={webhook._id}>
          <WebhookItem actions={actions} webhook={webhook} />
        </li>
      ))}
    </ul>
  );
}

function WebhookItem({
  actions,
  webhook,
}: {
  actions: WebhookActions;
  webhook: WebhookListItem;
}) {
  const [draftEvents, setDraftEvents] = useState<WebhookEvent[] | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const saveEvents = async (events: WebhookEvent[]) => {
    const saved = await withPending(setIsSaving, () =>
      actions.onSaveEvents(webhook._id, events)
    );
    if (saved) {
      setDraftEvents(null);
    }
  };

  return (
    <Card>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <WebhookSummary webhook={webhook} />
          <WebhookControls
            actions={actions}
            isEditing={draftEvents !== null}
            onToggleEditing={() =>
              setDraftEvents(draftEvents ? null : webhook.events)
            }
            webhook={webhook}
          />
        </div>
        {draftEvents ? (
          <div className="flex flex-col gap-4 border-border border-t pt-4">
            <WebhookEventsFieldset
              events={draftEvents}
              idPrefix={`webhook-${webhook._id}`}
              onChange={setDraftEvents}
            />
            <div className="flex justify-end gap-2">
              <Button onClick={() => setDraftEvents(null)} variant="ghost">
                Cancel
              </Button>
              <Button
                disabled={isSaving || draftEvents.length === 0}
                onClick={() => saveEvents(draftEvents)}
                tone="primary"
                variant="solid"
              >
                {isSaving ? "Saving…" : "Save events"}
              </Button>
            </div>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

function WebhookControls({
  actions,
  isEditing,
  onToggleEditing,
  webhook,
}: {
  actions: WebhookActions;
  isEditing: boolean;
  onToggleEditing: () => void;
  webhook: WebhookListItem;
}) {
  return (
    <div className="flex shrink-0 items-center gap-1">
      <Switch
        aria-label={`Enable webhook ${webhook.url}`}
        checked={webhook.isActive}
        onCheckedChange={(checked) => actions.onToggle(webhook._id, checked)}
      />
      <Button
        aria-label={`Send a test event to ${webhook.url}`}
        iconOnly
        onClick={() => actions.onSendTest(webhook._id)}
        size="sm"
        title="Send test event"
        variant="ghost"
      >
        <PaperPlaneTilt aria-hidden />
      </Button>
      <Button
        aria-expanded={isEditing}
        aria-label={`Edit events for ${webhook.url}`}
        iconOnly
        onClick={onToggleEditing}
        size="sm"
        title="Edit events"
        variant="ghost"
      >
        <PencilSimple aria-hidden />
      </Button>
      <Button
        aria-label={`Delete webhook ${webhook.url}`}
        iconOnly
        onClick={() => actions.onDelete(webhook._id)}
        size="sm"
        tone="danger"
        variant="ghost"
      >
        <Trash aria-hidden />
      </Button>
    </div>
  );
}

function WebhookSummary({ webhook }: { webhook: WebhookListItem }) {
  const failures = webhook.consecutiveFailures;
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div className="flex min-w-0 items-center gap-2">
        <p className="truncate font-mono text-label" title={webhook.url}>
          {webhook.url}
        </p>
        {webhook.isActive ? null : (
          <Badge color="neutral" size="sm">
            <PauseCircle aria-hidden />
            Paused
          </Badge>
        )}
      </div>
      {webhook.description ? (
        <p className="break-words text-body text-muted-foreground">
          {webhook.description}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-1">
        {webhook.events.map((event) => (
          <Badge key={event} size="sm" variant="outline">
            <span className="font-mono">{event}</span>
          </Badge>
        ))}
      </div>
      {failures > 0 ? (
        <p className="flex items-center gap-1.5 text-caption text-warning-text">
          <Warning aria-hidden className="size-4 shrink-0" />
          <span className="tabular-nums">
            {failures} consecutive {failures === 1 ? "failure" : "failures"}
            {webhook.pausedAutomatically ? ". Paused automatically." : ""}
          </span>
        </p>
      ) : null}
    </div>
  );
}
