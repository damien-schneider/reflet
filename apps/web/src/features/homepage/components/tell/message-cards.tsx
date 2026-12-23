import { Text } from "@ctrl-ui/react/ui/typography";
import { CheckCircle, EnvelopeSimple } from "@phosphor-icons/react";
import {
  movedTitle,
  shippedSubject,
} from "@reflet/backend/convex/notifications/told_words";
import { STATUS_DEFINITIONS } from "@reflet/backend/convex/organizations/status_definitions";
import { RELEASE } from "@/features/homepage/components/tell/tell-audiences";

export function WhatsNewCard() {
  return (
    <div className="flex flex-col gap-2.5 p-4.5">
      <div className="flex items-center justify-between gap-3">
        <Text size="label" tone="muted">
          What’s new in Acme Books
        </Text>
        <Text numeric size="caption" tone="muted">
          {RELEASE.version}
        </Text>
      </div>
      <div className="flex flex-col gap-1">
        <Text size="heading-4" weight="medium">
          {RELEASE.title}
        </Text>
        <Text size="label" tone="muted">
          {RELEASE.short}
        </Text>
      </div>
    </div>
  );
}

export function NotificationCard() {
  return (
    <div className="flex items-center gap-3 p-4">
      <span className="bg-pill text-brand-text grid size-9 shrink-0 place-items-center rounded-md">
        <CheckCircle aria-hidden size={18} />
      </span>
      <div className="flex min-w-0 flex-1 flex-col">
        <Text weight="medium">
          {movedTitle(STATUS_DEFINITIONS.completed.name)}
        </Text>
        <Text size="label" tone="muted">
          {RELEASE.answers}
        </Text>
      </div>
      <Text className="mt-0.5 self-start" numeric size="caption" tone="muted">
        10:31
      </Text>
    </div>
  );
}

export function EmailCard() {
  return (
    <div className="flex flex-col gap-2 p-4.5">
      <div className="flex items-center gap-2">
        <EnvelopeSimple aria-hidden size={16} />
        <Text className="flex-1" size="label" weight="medium">
          Acme Books
        </Text>
        <Text numeric size="caption" tone="muted">
          11:20
        </Text>
      </div>
      <div className="flex flex-col gap-1">
        <Text size="heading-4" weight="medium">
          {shippedSubject(RELEASE.title)}
        </Text>
        <Text size="label" tone="muted">
          You asked for this: {RELEASE.answers}
        </Text>
      </div>
    </div>
  );
}
