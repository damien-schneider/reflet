"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useMutation } from "convex/react";
import { useState } from "react";
import { StatusLine } from "@/features/support-email/components/status-line";
import { TaskError } from "@/features/support-email/components/task-error";
import { useEmailTask } from "@/features/support-email/hooks/use-email-task";

interface ForwardingTestProps {
  address: string;
  organizationId: Id<"organizations">;
  verifiedAt: number | undefined;
}

const statusText = (address: string, sentTo: string | null): string =>
  sentTo === address
    ? `We sent a test to ${address}. This step is done when it comes back through your forwarding, usually within a minute or two.`
    : "Set up forwarding in your mail app, then send a test to see that it works.";

/** Sends an email the long way round, and waits for it to come back. */
export function ForwardingTest({
  address,
  organizationId,
  verifiedAt,
}: ForwardingTestProps) {
  const sendTest = useMutation(api.support.email.settings.sendForwardingTest);
  const { error, isBusy, run } = useEmailTask(
    "Couldn’t send the test. Try again."
  );
  const [sentTo, setSentTo] = useState<string | null>(null);

  const send = async () => {
    const isSent = await run(() => sendTest({ organizationId }));
    if (isSent) {
      setSentTo(address);
    }
  };
  const idleLabel = verifiedAt || sentTo ? "Send another test" : "Send a test";

  return (
    <div className="flex flex-col items-start gap-3">
      <StatusLine isLive tone={verifiedAt ? "done" : "waiting"}>
        {verifiedAt
          ? "Forwarding works. New emails land in your inbox."
          : statusText(address, sentTo)}
      </StatusLine>
      <Button
        disabled={isBusy}
        focusableWhenDisabled
        onClick={send}
        size="sm"
        variant="surface"
      >
        {isBusy ? "Sending…" : idleLabel}
      </Button>
      <TaskError>{error}</TaskError>
    </div>
  );
}
