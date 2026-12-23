"use client";

import { Button, ButtonLink } from "@ctrl-ui/react/ui/button";
import { CheckCircle, LinkBreak } from "@phosphor-icons/react";
import { Suspense, useState } from "react";
import { Notice } from "@/components/state/notice";
import { PendingCard } from "@/features/auth/components/auth-status-card";
import { SoloCard, SoloStatus } from "@/features/portal/shell/solo-status";
import type { SubscriptionAction } from "@/features/subscriptions/hooks/use-subscription-link";
import { useSubscriptionLink } from "@/features/subscriptions/hooks/use-subscription-link";
import type { SubscriptionOutcome } from "@/features/subscriptions/lib/subscription-outcome";

const PENDING_LABEL = {
  confirm: "Confirming…",
  unsubscribe: "Unsubscribing…",
} as const;

function Pending({ action }: { action: SubscriptionAction }) {
  return (
    <SoloCard>
      <PendingCard>{PENDING_LABEL[action]}</PendingCard>
    </SoloCard>
  );
}

function UndoButton({ undo }: { undo: () => Promise<boolean> }) {
  const [state, setState] = useState<"idle" | "busy" | "failed">("idle");

  const press = async () => {
    setState("busy");
    if (!(await undo())) {
      setState("failed");
    }
  };

  return (
    <>
      <Button
        disabled={state === "busy"}
        focusableWhenDisabled
        onClick={press}
        size="lg"
        variant="surface"
      >
        {state === "busy" ? "Subscribing…" : "That was a mistake, undo"}
      </Button>
      <div className="empty:-mt-3" role="alert">
        {state === "failed" ? (
          <Notice tone="error">
            Couldn’t subscribe you again. Use the form on the changelog.
          </Notice>
        ) : null}
      </div>
    </>
  );
}

/** What can still be done, once the link did its work. */
function nextStep(
  { link, tone }: SubscriptionOutcome,
  undo: () => Promise<boolean>
) {
  const isUndoable = tone === "undoable";
  return link || isUndoable ? (
    <>
      {isUndoable ? <UndoButton undo={undo} /> : null}
      {link ? (
        <ButtonLink
          href={link.href}
          size="lg"
          variant={isUndoable ? "ghost" : "surface"}
        >
          {link.label}
        </ButtonLink>
      ) : null}
    </>
  ) : null;
}

function Outcome({ action }: { action: SubscriptionAction }) {
  const { outcome, undo } = useSubscriptionLink(action);

  if (!outcome) {
    return <Pending action={action} />;
  }

  const { text, title, tone } = outcome;
  const isFailed = tone === "failed";

  return (
    <SoloStatus
      action={isFailed ? undefined : nextStep(outcome, undo)}
      icon={isFailed ? LinkBreak : CheckCircle}
      title={title}
      tone={isFailed ? "danger" : "brand"}
    >
      {text}
    </SoloStatus>
  );
}

/** Where the confirm and unsubscribe links in emails lead. No account needed. */
export function SubscriptionPage({ action }: { action: SubscriptionAction }) {
  return (
    <Suspense fallback={<Pending action={action} />}>
      <Outcome action={action} />
    </Suspense>
  );
}
