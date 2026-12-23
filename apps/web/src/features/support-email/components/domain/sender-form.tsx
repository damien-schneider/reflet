"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useMutation } from "convex/react";
import { useState } from "react";
import { SenderField } from "@/features/support-email/components/domain/sender-field";
import { useEmailTask } from "@/features/support-email/hooks/use-email-task";
import type { SendingDomain } from "@/features/support-email/lib/support-email-types";
import { submitWith } from "@/lib/submit-with";

interface SenderFormProps {
  domain: SendingDomain;
  organizationId: Id<"organizations">;
}

export function SenderForm({ domain, organizationId }: SenderFormProps) {
  const updateSender = useMutation(
    api.support.email.domains.mutations.updateFromLocalPart
  );
  const { clearError, error, isBusy, run } = useEmailTask(
    "Couldn’t save the sender. Try again."
  );
  // Null until somebody types, so the field follows the saved sender.
  const [edit, setEdit] = useState<string | null>(null);
  const sender = (edit ?? domain.fromLocalPart).trim();
  const isUnchanged = sender.toLowerCase() === domain.fromLocalPart;

  const save = async () => {
    if (isUnchanged || isBusy) {
      return;
    }
    const isSaved = await run(() =>
      updateSender({ fromLocalPart: sender, organizationId })
    );
    if (isSaved) {
      setEdit(null);
    }
  };

  return (
    <form
      className="flex max-w-md flex-col items-start gap-3"
      noValidate
      onSubmit={submitWith(save)}
    >
      <SenderField
        domain={domain.domain}
        error={error}
        onChange={(value) => {
          setEdit(value);
          clearError();
        }}
        value={edit ?? domain.fromLocalPart}
      />
      {isUnchanged ? null : (
        <Button
          disabled={isBusy || !sender}
          focusableWhenDisabled
          size="sm"
          type="submit"
          variant="surface"
        >
          {isBusy ? "Saving…" : "Save"}
        </Button>
      )}
    </form>
  );
}
