"use client";

import { Button, ButtonLink } from "@ctrl-ui/react/ui/button";
import { Spinner } from "@ctrl-ui/react/ui/spinner";
import { Text } from "@ctrl-ui/react/ui/typography";
import { CheckCircle, LinkBreak } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { Suspense, useState } from "react";
import { Notice } from "@/components/state/notice";
import { AuthCard } from "@/features/auth/components/auth-card";
import { StatusCard } from "@/features/auth/components/auth-status-card";
import type { SubscriptionAction } from "@/features/subscriptions/hooks/use-subscription-link";
import { useSubscriptionLink } from "@/features/subscriptions/hooks/use-subscription-link";

/** Someone else's customer reads this: no Reflet navigation around it. */
function Frame({ children }: { children: ReactNode }) {
  return (
    <main className="bg-background flex min-h-dvh items-center justify-center px-5 py-10">
      <div className="w-full max-w-100">{children}</div>
    </main>
  );
}

const PENDING_LABEL = {
  confirm: "Confirming…",
  unsubscribe: "Unsubscribing…",
} as const;

function Pending({ action }: { action: SubscriptionAction }) {
  return (
    <AuthCard>
      <div
        className="flex min-h-40 flex-col items-center justify-center gap-4"
        role="status"
      >
        <Spinner aria-hidden="true" size="md" />
        <Text as="p" tone="muted">
          {PENDING_LABEL[action]}
        </Text>
      </div>
    </AuthCard>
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

function Outcome({ action }: { action: SubscriptionAction }) {
  const { outcome, undo } = useSubscriptionLink(action);

  if (!outcome) {
    return <Pending action={action} />;
  }

  const { link, text, title, tone } = outcome;
  const isFailed = tone === "failed";

  return (
    <StatusCard
      actions={
        <>
          {tone === "undoable" ? <UndoButton undo={undo} /> : null}
          {link ? (
            <ButtonLink
              href={link.href}
              size="lg"
              variant={tone === "undoable" ? "ghost" : "surface"}
            >
              {link.label}
            </ButtonLink>
          ) : null}
        </>
      }
      icon={isFailed ? LinkBreak : CheckCircle}
      title={title}
      tone={isFailed ? "danger" : "brand"}
    >
      {text}
    </StatusCard>
  );
}

/** Where the confirm and unsubscribe links in emails lead. No account needed. */
export function SubscriptionPage({ action }: { action: SubscriptionAction }) {
  return (
    <Frame>
      <Suspense fallback={<Pending action={action} />}>
        <Outcome action={action} />
      </Suspense>
    </Frame>
  );
}
