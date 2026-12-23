"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useMutation } from "convex/react";
import { CommandRow } from "@/components/developer/command-row";
import { TaskError } from "@/features/support-email/components/task-error";
import { useEmailTask } from "@/features/support-email/hooks/use-email-task";

interface InboundAddressProps {
  address: string | undefined;
  organizationId: Id<"organizations">;
}

/** The address Reflet listens on. It is made once and then only copied. */
export function InboundAddress({
  address,
  organizationId,
}: InboundAddressProps) {
  const createAlias = useMutation(
    api.support.email.settings.createInboundAlias
  );
  const { error, isBusy, run } = useEmailTask(
    "Couldn’t create the address. Try again."
  );
  if (address) {
    return <CommandRow command={address} copyLabel="Copy the address" />;
  }
  return (
    <div className="flex flex-col items-start gap-2">
      <Button
        disabled={isBusy}
        focusableWhenDisabled
        onClick={() => run(() => createAlias({ organizationId }))}
        size="sm"
        variant="solid"
      >
        {isBusy ? "Creating…" : "Create the address"}
      </Button>
      <TaskError>{error}</TaskError>
    </div>
  );
}
