"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Field, FieldError, FieldLabel } from "@ctrl-ui/react/ui/field";
import { Input } from "@ctrl-ui/react/ui/input";
import { InputGroup, InputGroupAddon } from "@ctrl-ui/react/ui/input-group";
import { Eye, EyeSlash } from "@phosphor-icons/react";
import { useState } from "react";
import type { UseFormRegisterReturn } from "react-hook-form";

interface PasswordInputFieldProps {
  /** On the label's row, e.g. a link for whoever forgot it. */
  action?: React.ReactNode;
  autoComplete: "current-password" | "new-password";
  error?: string;
  hint?: React.ReactNode;
  id: string;
  label: string;
  register: UseFormRegisterReturn;
  size?: "md" | "lg";
  /** For the browser tests: `<testId>-input` and `<testId>-error`. */
  testId?: string;
}

/** A password that can be shown while it is typed. */
export function PasswordInputField({
  action,
  autoComplete,
  error,
  hint,
  id,
  label,
  register,
  size = "md",
  testId,
}: PasswordInputFieldProps) {
  const [isShown, setIsShown] = useState(false);

  return (
    <Field>
      <div className="flex w-full items-baseline justify-between gap-3">
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
        {action}
      </div>
      <InputGroup size={size}>
        <Input
          aria-invalid={Boolean(error) || undefined}
          autoComplete={autoComplete}
          data-testid={testId ? `${testId}-input` : undefined}
          id={id}
          spellCheck={false}
          type={isShown ? "text" : "password"}
          {...register}
        />
        <InputGroupAddon className="ml-auto">
          <Button
            aria-label={`${isShown ? "Hide" : "Show"} ${label.toLowerCase()}`}
            iconOnly
            onClick={() => setIsShown((shown) => !shown)}
            size={size === "lg" ? "sm" : "xs"}
            type="button"
            variant="ghost"
          >
            {isShown ? <EyeSlash /> : <Eye />}
          </Button>
        </InputGroupAddon>
      </InputGroup>
      {hint}
      {error ? (
        <FieldError data-testid={testId ? `${testId}-error` : undefined} match>
          {error}
        </FieldError>
      ) : null}
    </Field>
  );
}
