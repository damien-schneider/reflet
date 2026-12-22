"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@ctrl-ui/react/ui/field";
import { Input } from "@ctrl-ui/react/ui/input";
import { InputGroup, InputGroupAddon } from "@ctrl-ui/react/ui/input-group";
import { EnvelopeSimpleIcon } from "@phosphor-icons/react";
import type { RefObject } from "react";

const EMAIL_PATTERN = /^\S+@\S+\.\S+$/;

export const isEmail = (value: string): boolean =>
  EMAIL_PATTERN.test(value.trim());

interface ReplyToFieldProps {
  inputRef: RefObject<HTMLInputElement | null>;
  /** The address of an account, or the one used last time. */
  isSettled: boolean;
  onChange?: (email: string) => void;
  /** Left out for an account: its address is changed in the account. */
  onEdit?: () => void;
  problem: string | null;
  value: string;
}

/** Where the team can write back to. */
export function ReplyToField({
  inputRef,
  isSettled,
  onChange,
  onEdit,
  problem,
  value,
}: ReplyToFieldProps) {
  return (
    <Field invalid={problem !== null}>
      <FieldLabel>Reply to</FieldLabel>
      <InputGroup size="lg">
        <InputGroupAddon>
          <EnvelopeSimpleIcon aria-hidden="true" />
        </InputGroupAddon>
        <Input
          autoComplete="email"
          inputMode="email"
          name="email"
          onChange={(event) => onChange?.(event.currentTarget.value)}
          placeholder="you@company.com"
          readOnly={isSettled}
          ref={inputRef}
          type="email"
          value={value}
        />
        {isSettled && onEdit ? (
          <InputGroupAddon>
            <Button
              aria-label="Use another address"
              onClick={onEdit}
              variant="quiet"
            >
              Edit
            </Button>
          </InputGroupAddon>
        ) : null}
      </InputGroup>
      {problem ? <FieldError match>{problem}</FieldError> : null}
      {problem === null && !isSettled ? (
        <FieldDescription>
          We send a link to confirm it. After that, replies can reach you by
          email too.
        </FieldDescription>
      ) : null}
    </Field>
  );
}
