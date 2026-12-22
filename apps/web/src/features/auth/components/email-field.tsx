import { Field, FieldError, FieldLabel } from "@ctrl-ui/react/ui/field";
import { Input } from "@ctrl-ui/react/ui/input";
import type { UseFormRegisterReturn } from "react-hook-form";

interface EmailFieldProps {
  error?: string;
  register: UseFormRegisterReturn;
}

/** The address of an account, on every page that asks for one. */
export function EmailField({ error, register }: EmailFieldProps) {
  return (
    <Field invalid={Boolean(error)}>
      <FieldLabel htmlFor="email">Email</FieldLabel>
      <Input
        autoCapitalize="none"
        autoComplete="email"
        data-testid="email-input"
        id="email"
        inputMode="email"
        placeholder="name@company.com"
        size="lg"
        spellCheck={false}
        type="email"
        {...register}
      />
      {error ? <FieldError match>{error}</FieldError> : null}
    </Field>
  );
}
