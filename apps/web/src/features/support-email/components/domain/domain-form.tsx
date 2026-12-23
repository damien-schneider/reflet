"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@ctrl-ui/react/ui/field";
import { Input } from "@ctrl-ui/react/ui/input";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useMutation } from "convex/react";
import { useId, useState } from "react";
import { SenderField } from "@/features/support-email/components/domain/sender-field";
import { useEmailTask } from "@/features/support-email/hooks/use-email-task";
import { submitWith } from "@/lib/submit-with";

const DEFAULT_SENDER = "support";

export function DomainForm({
  organizationId,
}: {
  organizationId: Id<"organizations">;
}) {
  const id = useId();
  const addDomain = useMutation(
    api.support.email.domains.mutations.addSendingDomain
  );
  const { clearError, error, isBusy, run } = useEmailTask(
    "Couldn’t add the domain. Try again."
  );
  const [domain, setDomain] = useState("");
  const [fromLocalPart, setFromLocalPart] = useState(DEFAULT_SENDER);

  const add = async () => {
    await run(() => addDomain({ domain, fromLocalPart, organizationId }));
  };

  return (
    <form
      className="flex max-w-md flex-col items-start gap-4"
      noValidate
      onSubmit={submitWith(add)}
    >
      <Field>
        <FieldLabel htmlFor={id}>Subdomain</FieldLabel>
        <Input
          aria-describedby={error ? `${id}-error` : `${id}-hint`}
          aria-invalid={error ? true : undefined}
          autoCapitalize="none"
          id={id}
          inputMode="url"
          onChange={(event) => {
            setDomain(event.currentTarget.value);
            clearError();
          }}
          placeholder="support.example.com"
          spellCheck={false}
          value={domain}
        />
        {error ? (
          <FieldError id={`${id}-error`} match role="alert">
            {error}
          </FieldError>
        ) : (
          <FieldDescription id={`${id}-hint`}>
            Use one only for this, so your other email is not affected.
          </FieldDescription>
        )}
      </Field>
      <SenderField
        domain={domain.trim() || "support.example.com"}
        onChange={(value) => {
          setFromLocalPart(value);
          clearError();
        }}
        value={fromLocalPart}
      />
      <Button
        disabled={isBusy || !domain.trim() || !fromLocalPart.trim()}
        focusableWhenDisabled
        size="sm"
        type="submit"
        variant="surface"
      >
        {isBusy ? "Adding…" : "Add domain"}
      </Button>
    </form>
  );
}
