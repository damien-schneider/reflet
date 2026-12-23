"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import { ArrowClockwise } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import { usePaginatedQuery } from "convex/react";
import { ListSkeleton } from "@/components/list/list-skeleton";
import { DeliveryStatus } from "@/features/webhooks/components/delivery-status";
import { eventLabel } from "@/features/webhooks/lib/webhook-events";
import type { Delivery, Webhook } from "@/features/webhooks/lib/webhook-facts";
import {
  deliveryDetail,
  deliveryMoment,
  deliveryState,
} from "@/features/webhooks/lib/webhook-facts";

const PAGE_SIZE = 8;

interface DeliveryRowProps {
  delivery: Delivery;
  onSendAgain: (deliveryId: Delivery["_id"]) => void;
}

function DeliveryRow({ delivery, onSendAgain }: DeliveryRowProps) {
  const detail = deliveryDetail(delivery);
  return (
    <li className="grid min-h-11 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-0.5 py-1.5 md:grid-cols-[8.5rem_8.5rem_minmax(0,1fr)_9rem_7.5rem]">
      <div className="max-md:order-2">
        <DeliveryStatus state={deliveryState(delivery)} />
      </div>
      <Text className="truncate" title={delivery.event}>
        {eventLabel(delivery.event)}
      </Text>
      <Text
        className="truncate max-md:order-3 max-md:col-span-2"
        title={detail}
        tone="muted"
      >
        {detail}
      </Text>
      <Text className="truncate max-md:order-2 max-md:text-end" tone="muted">
        <time dateTime={new Date(delivery.createdAt).toISOString()}>
          {deliveryMoment(delivery)}
        </time>
      </Text>
      <div className="flex justify-end max-md:-me-2">
        {delivery.status === "pending" ? null : (
          <Button
            aria-label={`Send ${eventLabel(delivery.event)} of ${deliveryMoment(delivery)} again`}
            onClick={() => onSendAgain(delivery._id)}
            size="xs"
            variant="ghost"
          >
            <ArrowClockwise aria-hidden="true" />
            Send again
          </Button>
        )}
      </div>
    </li>
  );
}

interface DeliveryListProps {
  onSendAgain: (deliveryId: Delivery["_id"]) => void;
  webhookId: Webhook["_id"];
}

/** Everything sent to one endpoint, newest first. */
export function DeliveryList({ onSendAgain, webhookId }: DeliveryListProps) {
  const { loadMore, results, status } = usePaginatedQuery(
    api.webhooks.deliveries.list,
    { webhookId },
    { initialNumItems: PAGE_SIZE }
  );

  if (status === "LoadingFirstPage") {
    return <ListSkeleton label="Loading deliveries" rows={3} shape="table" />;
  }
  if (results.length === 0) {
    return (
      <Text as="p" className="text-pretty" tone="muted">
        Nothing sent yet. Send a test event to see what your endpoint answers.
      </Text>
    );
  }
  return (
    <div className="flex flex-col items-start gap-2">
      <ul
        aria-label="Deliveries"
        className="divide-line flex w-full flex-col divide-y"
      >
        {results.map((delivery) => (
          <DeliveryRow
            delivery={delivery}
            key={delivery._id}
            onSendAgain={onSendAgain}
          />
        ))}
      </ul>
      {status === "Exhausted" ? null : (
        <Button
          disabled={status === "LoadingMore"}
          focusableWhenDisabled
          onClick={() => loadMore(PAGE_SIZE)}
          variant="surface"
        >
          Show older
        </Button>
      )}
    </div>
  );
}
