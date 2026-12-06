import { Badge } from "@ctrl-ui/react/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@ctrl-ui/react/ui/table";
import { Text } from "@ctrl-ui/react/ui/typography";
import {
  ArrowsClockwise,
  CheckCircle,
  Hourglass,
  MinusCircle,
  XCircle,
} from "@phosphor-icons/react";
import type { Doc } from "@reflet/backend/convex/_generated/dataModel";
import { formatDistanceToNow } from "date-fns";
import type { WebhookListItem } from "../hooks/use-webhooks";

const DELIVERY_STATUS = {
  failed: { color: "red", icon: XCircle, label: "Failed" },
  pending: { color: "yellow", icon: Hourglass, label: "Pending" },
  retrying: { color: "yellow", icon: ArrowsClockwise, label: "Retrying" },
  skipped: { color: "neutral", icon: MinusCircle, label: "Skipped" },
  success: { color: "green", icon: CheckCircle, label: "Delivered" },
} as const;

type Delivery = Doc<"webhookDeliveries">;

function statusOf(delivery: Delivery) {
  const isRetrying = delivery.status === "pending" && delivery.attempts > 0;
  return DELIVERY_STATUS[isRetrying ? "retrying" : delivery.status];
}

function detailsOf(delivery: Delivery): string {
  if (delivery.status === "pending" && delivery.nextAttemptAt) {
    const next = formatDistanceToNow(delivery.nextAttemptAt, {
      addSuffix: true,
    });
    return `${delivery.lastError ?? "Failed"}. Next try ${next}`;
  }
  return delivery.lastError ?? "None";
}

export function WebhookDeliveries({
  deliveries,
  webhooks,
}: {
  deliveries: Delivery[];
  webhooks: WebhookListItem[];
}) {
  const urlById = new Map(
    webhooks.map((webhook) => [webhook._id, webhook.url])
  );
  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Event</TableHead>
            <TableHead>Endpoint</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Attempts</TableHead>
            <TableHead>Details</TableHead>
            <TableHead>When</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {deliveries.map((delivery) => (
            <DeliveryRow
              delivery={delivery}
              key={delivery._id}
              url={urlById.get(delivery.webhookId)}
            />
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function DeliveryRow({ delivery, url }: { delivery: Delivery; url?: string }) {
  const status = statusOf(delivery);
  const details = detailsOf(delivery);
  return (
    <TableRow>
      <TableCell>
        <Text mono size="caption">
          {delivery.event === "ping" ? "ping (test)" : delivery.event}
        </Text>
      </TableCell>
      <TableCell className="max-w-48 truncate" title={url}>
        <Text mono size="caption" tone="muted">
          {url}
        </Text>
      </TableCell>
      <TableCell>
        <Badge color={status.color} size="sm">
          <status.icon aria-hidden />
          {status.label}
        </Badge>
      </TableCell>
      <TableCell className="text-right">
        <Text numeric>{delivery.attempts}</Text>
      </TableCell>
      <TableCell className="max-w-56 truncate" title={details}>
        <Text tone="muted">{details}</Text>
      </TableCell>
      <TableCell className="whitespace-nowrap">
        <Text tone="muted">
          <time dateTime={new Date(delivery.createdAt).toISOString()}>
            {formatDistanceToNow(delivery.createdAt, { addSuffix: true })}
          </time>
        </Text>
      </TableCell>
    </TableRow>
  );
}
