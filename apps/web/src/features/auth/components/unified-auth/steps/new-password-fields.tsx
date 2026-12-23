"use client";

import { FieldDescription } from "@ctrl-ui/react/ui/field";
import type { UseFormRegisterReturn } from "react-hook-form";
import { PasswordInputField } from "@/features/account/components/profile/password-input-field";
import {
  PASSWORD_LENGTH_HINT,
  PASSWORDS_DIFFER,
} from "@/features/auth/lib/auth-schemas";

interface NewPasswordFieldsProps {
  /** Registered with `deps: "password"`, so changing the first checks both. */
  confirm: UseFormRegisterReturn<"confirmPassword">;
  confirmError?: string;
  /** Typing on cannot make them the same anymore. */
  isMismatch: boolean;
  /** "Password" for a new account, "New password" for a reset. */
  label: string;
  password: UseFormRegisterReturn<"password">;
  passwordError?: string;
}

/** A new password, twice, with what is wrong next to the field it is about. */
export function NewPasswordFields({
  confirm,
  confirmError,
  isMismatch,
  label,
  password,
  passwordError,
}: NewPasswordFieldsProps) {
  return (
    <>
      <PasswordInputField
        autoComplete="new-password"
        error={passwordError}
        hint={
          passwordError ? null : (
            <FieldDescription>{PASSWORD_LENGTH_HINT}</FieldDescription>
          )
        }
        id="password"
        label={label}
        register={password}
        size="lg"
        testId="password"
      />
      <PasswordInputField
        autoComplete="new-password"
        error={isMismatch ? PASSWORDS_DIFFER : confirmError}
        id="confirmPassword"
        label="Confirm password"
        register={confirm}
        size="lg"
        testId="confirm-password"
      />
    </>
  );
}
