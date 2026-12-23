"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { toast } from "@ctrl-ui/react/ui/toast";
import { Text } from "@ctrl-ui/react/ui/typography";
import { X } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useMutation, usePaginatedQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useState } from "react";
import { ListSkeleton } from "@/components/list/list-skeleton";
import { PersonAvatar } from "@/components/person/person-avatar";
import { DestructiveConfirmDialog } from "@/components/ui/destructive-confirm-dialog";
import { convexErrorMessage } from "@/lib/convex-error-message";
import { dayLabel } from "@/lib/moment-label";

const PAGE_SIZE = 50;

type Subscriber = FunctionReturnType<
  typeof api.changelog.subscribers.team.list
>["page"][number];

const factOf = ({ name, email, state, subscribedAt }: Subscriber): string => {
  if (state === "waiting") {
    return name
      ? `${email}, has not confirmed yet`
      : "Has not confirmed the address yet";
  }
  const day = dayLabel(subscribedAt);
  return name ? `${email}, since ${day}` : `Since ${day}`;
};

function SubscriberItem({
  onRemove,
  subscriber,
}: {
  onRemove: () => void;
  subscriber: Subscriber;
}) {
  const { email, image, name } = subscriber;
  return (
    <li className="flex items-center gap-3 py-2">
      <PersonAvatar person={{ avatarUrl: image, email, name }} size={28} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Text className="truncate" size="label" title={email} weight="medium">
          {name ?? email}
        </Text>
        <Text className="truncate" size="caption" tone="muted">
          {factOf(subscriber)}
        </Text>
      </div>
      <Button
        aria-label={`Remove ${name ?? email}`}
        iconOnly
        onClick={onRemove}
        size="xs"
        variant="ghost"
      >
        <X aria-hidden="true" />
      </Button>
    </li>
  );
}

interface SubscriberListProps {
  organizationId: Id<"organizations">;
  search: string;
}

/** Everyone who left an address on the changelog, newest first. */
export function SubscriberList({
  organizationId,
  search,
}: SubscriberListProps) {
  const { loadMore, results, status } = usePaginatedQuery(
    api.changelog.subscribers.team.list,
    { organizationId, search: search || undefined },
    { initialNumItems: PAGE_SIZE }
  );
  const removeSubscriber = useMutation(api.changelog.subscribers.team.remove);
  const [leaving, setLeaving] = useState<Subscriber | null>(null);

  const handleRemove = async () => {
    if (!leaving) {
      return;
    }
    try {
      await removeSubscriber({ id: leaving.id });
      toast.success(`${leaving.email} gets no more release emails`);
    } catch (error) {
      toast.error(
        convexErrorMessage(error, "Couldn’t remove this address. Try again.")
      );
    }
  };

  if (status === "LoadingFirstPage") {
    return <ListSkeleton label="Loading subscribers" shape="message" />;
  }
  return (
    <div className="flex flex-col gap-3">
      {results.length === 0 && status === "Exhausted" ? (
        <Text as="p" tone="muted">
          {search
            ? `Nobody matches “${search}”.`
            : "Nobody subscribed yet. Share the link above, or put the changelog inside your product."}
        </Text>
      ) : null}
      <ul aria-label="Subscribers" className="divide-line divide-y">
        {results.map((subscriber) => (
          <SubscriberItem
            key={subscriber.id}
            onRemove={() => setLeaving(subscriber)}
            subscriber={subscriber}
          />
        ))}
      </ul>
      {status === "Exhausted" ? null : (
        <Button
          className="self-start"
          disabled={status === "LoadingMore"}
          focusableWhenDisabled
          onClick={() => loadMore(PAGE_SIZE)}
          variant="surface"
        >
          {status === "LoadingMore" ? "Loading…" : "Load more"}
        </Button>
      )}
      <DestructiveConfirmDialog
        confirmLabel="Remove"
        description="They get no more release emails. They can subscribe again on your changelog."
        onConfirm={handleRemove}
        onOpenChange={(isOpen) => setLeaving(isOpen ? leaving : null)}
        open={leaving !== null}
        title={`Remove ${leaving?.name ?? leaving?.email ?? "this subscriber"}?`}
      />
    </div>
  );
}
