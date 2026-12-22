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
import { sourceUrl } from "@/features/ai-context/lib/source-facts";
import { useProjectContext } from "@/features/project/components/project-context";
import { convexErrorMessage } from "@/lib/convex-error-message";

const ERROR_ID = "ai-source-error";
const HINT_ID = "ai-source-hint";

export function AddSourceForm() {
  const { organizationId } = useProjectContext();
  const create = useMutation(api.integrations.website_references.create);
  const [text, setText] = useState("");
  const [isAdding, setIsAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const add = async () => {
    const url = sourceUrl(text);
    if (!url) {
      setError("Write the address of a page, like docs.example.com/start.");
      return;
    }
    setIsAdding(true);
    setError(null);
    try {
      await create({ organizationId, url });
      setText("");
    } catch (reason) {
      setError(convexErrorMessage(reason, "Couldn’t add the page."));
    }
    setIsAdding(false);
  };

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void add();
      }}
    >
      <Field invalid={error !== null}>
        <FieldLabel htmlFor="ai-source">Add a page</FieldLabel>
        <div className="flex w-full items-center gap-3">
          <div className="min-w-0 flex-1">
            <Input
              aria-describedby={error ? ERROR_ID : HINT_ID}
              autoCapitalize="none"
              autoComplete="off"
              id="ai-source"
              inputMode="url"
              onChange={(event) => {
                setText(event.target.value);
                setError(null);
              }}
              placeholder="docs.example.com/start"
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
            Add page
          </Button>
        </div>
        {error ? (
          <FieldError id={ERROR_ID} match role="alert">
            {error}
          </FieldError>
        ) : (
          <FieldDescription id={HINT_ID}>
            One public page at a time, not the whole site. Pages that say what
            your product does work best.
          </FieldDescription>
        )}
      </Field>
    </form>
  );
}
