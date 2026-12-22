import { Field, FieldError, FieldLabel } from "@ctrl-ui/react/ui/field";
import { Input } from "@ctrl-ui/react/ui/input";
import { InputGroup, InputGroupAddon } from "@ctrl-ui/react/ui/input-group";
import { useId } from "react";

interface SenderFieldProps {
  domain: string;
  error?: string | null;
  onChange: (value: string) => void;
  value: string;
}

/** The part before the @. The rest is the domain, so it cannot be mistyped. */
export function SenderField({
  domain,
  error = null,
  onChange,
  value,
}: SenderFieldProps) {
  const id = useId();
  return (
    <Field>
      <FieldLabel htmlFor={id}>Replies come from</FieldLabel>
      <InputGroup>
        <Input
          aria-describedby={error ? `${id}-error` : `${id}-domain`}
          aria-invalid={error ? true : undefined}
          autoCapitalize="none"
          id={id}
          onChange={(event) => onChange(event.currentTarget.value)}
          spellCheck={false}
          value={value}
        />
        <InputGroupAddon id={`${id}-domain`}>
          <span className="max-w-[50vw] truncate sm:max-w-64">@{domain}</span>
        </InputGroupAddon>
      </InputGroup>
      {error ? (
        <FieldError id={`${id}-error`} match role="alert">
          {error}
        </FieldError>
      ) : null}
    </Field>
  );
}
