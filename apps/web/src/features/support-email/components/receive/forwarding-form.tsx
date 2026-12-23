"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Field, FieldError, FieldLabel } from "@ctrl-ui/react/ui/field";
import { Input } from "@ctrl-ui/react/ui/input";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useMutation } from "convex/react";
import { useId, useState } from "react";
import { useEmailTask } from "@/features/support-email/hooks/use-email-task";
import { submitWith } from "@/lib/submit-with";

interface ForwardingFormProps {
  current: string | undefined;
  organizationId: Id<"organizations">;
}

/** The mailbox customers already know. Reflet sends its test there. */
export function ForwardingForm({
  current,
  organizationId,
}: ForwardingFormProps) {
  const id = useId();
  const saveAddress = useMutation(
    api.support.email.settings.setForwardingAddress
  );
  const { clearError, error, isBusy, run } = useEmailTask(
    "Couldn’t save the address. Try again."
  );
  // Null until somebody types, so the field follows the saved address.
  const [edit, setEdit] = useState<string | null>(null);
  const address = (edit ?? current ?? "").trim();
  const isUnchanged = address.toLowerCase() === (current ?? "");

  const save = async () => {
    if (isUnchanged || isBusy) {
      return;
    }
    const isSaved = await run(() => saveAddress({ address, organizationId }));
    if (isSaved) {
      setEdit(null);
    }
  };

  return (
    <form noValidate onSubmit={submitWith(save)}>
      <Field>
        <FieldLabel htmlFor={id}>Address your customers write to</FieldLabel>
        <div className="flex max-w-md flex-col gap-2 sm:flex-row">
          <Input
            aria-describedby={error ? `${id}-error` : undefined}
            aria-invalid={error ? true : undefined}
            autoCapitalize="none"
            autoComplete="email"
            className="sm:flex-1"
            id={id}
            inputMode="email"
            onChange={(event) => {
              setEdit(event.currentTarget.value);
              clearError();
            }}
            placeholder="support@example.com"
            spellCheck={false}
            type="email"
            value={edit ?? current ?? ""}
          />
          {isUnchanged ? null : (
            <Button
              disabled={isBusy}
              focusableWhenDisabled
              type="submit"
              variant="surface"
            >
              {isBusy ? "Saving…" : "Save"}
            </Button>
          )}
        </div>
        {error ? (
          <FieldError id={`${id}-error`} match role="alert">
            {error}
          </FieldError>
        ) : null}
      </Field>
    </form>
  );
}
