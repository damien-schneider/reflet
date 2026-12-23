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
import { useId, useState } from "react";
import { convexErrorMessage } from "@/lib/convex-error-message";
import { submitWith } from "@/lib/submit-with";

interface AddAddressFormProps {
  /** On the button, e.g. "Add domain". */
  action: string;
  /** Said when the server refuses without a reason of its own. */
  failed: string;
  hint: string;
  label: string;
  onAdd: (address: string) => Promise<unknown>;
  placeholder: string;
  /** The address in what was typed, `null` when there is none. */
  read: (text: string) => string | null;
  /** Said when `read` finds no address, with an example of a good one. */
  wrong: string;
}

/** One field and one button, for a web address the workspace adds. */
export function AddAddressForm({
  action,
  failed,
  hint,
  label,
  onAdd,
  placeholder,
  read,
  wrong,
}: AddAddressFormProps) {
  const id = useId();
  const noteId = `${id}-note`;
  const [text, setText] = useState("");
  const [isAdding, setIsAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const add = async () => {
    const address = read(text);
    if (!address) {
      setError(wrong);
      return;
    }
    setIsAdding(true);
    setError(null);
    try {
      await onAdd(address);
      setText("");
    } catch (reason) {
      setError(convexErrorMessage(reason, failed));
    }
    setIsAdding(false);
  };

  return (
    <form noValidate onSubmit={submitWith(add)}>
      <Field invalid={error !== null}>
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
        <div className="flex w-full items-center gap-3">
          <div className="min-w-0 flex-1">
            <Input
              aria-describedby={noteId}
              autoCapitalize="none"
              autoComplete="off"
              id={id}
              inputMode="url"
              onChange={(event) => {
                setText(event.target.value);
                setError(null);
              }}
              placeholder={placeholder}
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
            {action}
          </Button>
        </div>
        {error ? (
          <FieldError id={noteId} match role="alert">
            {error}
          </FieldError>
        ) : (
          <FieldDescription id={noteId}>{hint}</FieldDescription>
        )}
      </Field>
    </form>
  );
}
