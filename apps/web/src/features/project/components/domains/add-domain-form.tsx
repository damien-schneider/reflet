"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@ctrl-ui/react/ui/field";
import { Input } from "@ctrl-ui/react/ui/input";
import { Spinner } from "@ctrl-ui/react/ui/spinner";
import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import { useState } from "react";
import { useProjectContext } from "@/features/project/components/project-context";
import { cleanDomain, isDomain } from "@/features/project/lib/domain-facts";
import { convexErrorMessage } from "@/lib/convex-error-message";
import { submitWith } from "@/lib/submit-with";

const HINT_ID = "custom-domain-hint";
const ERROR_ID = "custom-domain-error";

export function AddDomainForm() {
  const { organizationId } = useProjectContext();
  const addDomain = useMutation(api.domains.publicMutations.addDomain);
  const [text, setText] = useState("");
  const [isAdding, setIsAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const add = async () => {
    const domain = cleanDomain(text);
    if (!isDomain(domain)) {
      setError("Write a domain like feedback.example.com.");
      return;
    }
    setIsAdding(true);
    setError(null);
    try {
      await addDomain({ domain, organizationId });
    } catch (reason) {
      setError(
        convexErrorMessage(reason, "Couldn’t add the domain. Try again.")
      );
    }
    setIsAdding(false);
  };

  return (
    <form noValidate onSubmit={submitWith(add)}>
      <Field invalid={error !== null}>
        <FieldLabel htmlFor="custom-domain">Domain</FieldLabel>
        <div className="flex w-full items-center gap-3">
          <div className="min-w-0 flex-1">
            <Input
              aria-describedby={error ? ERROR_ID : HINT_ID}
              autoCapitalize="none"
              autoComplete="off"
              id="custom-domain"
              inputMode="url"
              onChange={(event) => {
                setText(event.target.value);
                setError(null);
              }}
              placeholder="feedback.example.com"
              spellCheck={false}
              value={text}
            />
          </div>
          <Button
            disabled={isAdding}
            focusableWhenDisabled
            type="submit"
            variant="solid"
          >
            {isAdding ? <Spinner aria-hidden="true" size="xs" /> : null}
            Add domain
          </Button>
        </div>
        {error ? (
          <FieldError id={ERROR_ID} match role="alert">
            {error}
          </FieldError>
        ) : (
          <FieldDescription id={HINT_ID}>
            A subdomain of a domain you own. Next you add its DNS records.
          </FieldDescription>
        )}
      </Field>
    </form>
  );
}
